import "server-only";

import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { chmod, mkdir, readdir, rename, rm, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { createGzip } from "node:zlib";
import {
  backupUnavailableReason,
  buildBackupFilename,
  buildDumpArgs,
  isValidBackupFilename,
  parseDatabaseUrl,
  sanitizeBackupError,
  selectBackupsToPrune,
} from "./backupFiles";

/**
 * Admin backup system core (server-only). Creates gzipped database backups with
 * mariadb-dump (mysqldump fallback) into `<project root>/backups/` — never under
 * `public/` — with a 120 s time limit, a single-run lock and 14-file retention.
 *
 * The database password is passed only through the child's environment
 * (`MYSQL_PWD`); it never appears in the command line, in errors or in the UI.
 */

const BACKUP_TIMEOUT_MS = 120_000;

export interface BackupFileInfo {
  filename: string;
  sizeBytes: number;
  createdAt: string;
}

/** The backup directory: `<project root>/backups` (git-ignored, never public). */
export function backupsRoot(): string {
  return path.join(process.cwd(), "backups");
}

function dumpCandidates(): string[] {
  const exe = process.platform === "win32" ? ".exe" : "";
  const configured = process.env.MARIADB_BIN?.trim();
  if (configured) {
    // MARIADB_BIN may point at the tools' folder or at the dump binary itself.
    const isBinary = /mariadb-dump(\.exe)?$|mysqldump(\.exe)?$/.test(configured);
    return [
      isBinary ? configured : path.join(configured, `mariadb-dump${exe}`),
      `mariadb-dump${exe}`,
      `mysqldump${exe}`,
    ];
  }
  const candidates = [`mariadb-dump${exe}`, `mysqldump${exe}`];
  if (process.platform === "win32") {
    // Local development convenience (same default as scripts/ops/backup-local-db.mjs);
    // on the live host the tools sit in /usr/bin and PATH lookup finds them.
    for (const folder of ["C:\\Program Files\\MariaDB 11.4\\bin", "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin"]) {
      candidates.push(path.join(folder, `mariadb-dump${exe}`), path.join(folder, `mysqldump${exe}`));
    }
  }
  return candidates;
}

type DumpOutcome = { ok: true } | { ok: false; error: string; notFound: boolean };

function tryDump(
  binary: string,
  args: string[],
  connection: { password: string; host: string; user: string; database: string },
  outPath: string,
): Promise<DumpOutcome> {
  const secrets = [connection.password, connection.user, connection.host, connection.database, process.cwd()];
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(binary, args, {
        env: { ...process.env, MYSQL_PWD: connection.password },
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch {
      resolve({ ok: false, error: "", notFound: true });
      return;
    }

    const gzip = createGzip();
    const out = createWriteStream(outPath, { mode: 0o600 });
    let stderr = "";
    let timedOut = false;
    let writeFailed = false;
    let childClosed = false;
    let childCode: number | null = null;
    let outFinished = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, BACKUP_TIMEOUT_MS);

    child.stdout!.pipe(gzip).pipe(out);

    child.stderr!.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
      if (stderr.length > 8000) stderr = stderr.slice(0, 8000);
    });

    function settle() {
      if (!childClosed || !outFinished) return;
      clearTimeout(timer);
      if (timedOut) resolve({ ok: false, error: "The backup timed out after 120 seconds.", notFound: false });
      else if (writeFailed) resolve({ ok: false, error: "Writing the backup file failed.", notFound: false });
      else if (childCode === 0) resolve({ ok: true });
      else resolve({ ok: false, error: sanitizeBackupError(stderr, secrets), notFound: false });
    }

    child.on("error", (error: NodeJS.ErrnoException) => {
      childClosed = true;
      childCode = null;
      writeFailed = true;
      outFinished = true;
      clearTimeout(timer);
      out.destroy();
      resolve({
        ok: false,
        error: "",
        notFound: error.code === "ENOENT",
      });
    });
    child.on("close", (code) => {
      childClosed = true;
      childCode = code;
      settle();
    });

    out.on("finish", () => {
      outFinished = true;
      settle();
    });
    out.on("error", () => {
      writeFailed = true;
      outFinished = true;
      child.kill("SIGTERM");
      settle();
    });
  });
}

async function runDump(
  connection: Parameters<typeof buildDumpArgs>[0],
  outPath: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const args = buildDumpArgs(connection);
  for (const binary of dumpCandidates()) {
    const outcome = await tryDump(binary, args, connection, outPath);
    if (outcome.ok) return outcome;
    if (!outcome.notFound) return { ok: false, error: outcome.error };
  }
  return { ok: false, error: "No database dump tool was found on the server (mariadb-dump or mysqldump)." };
}

async function pruneOldBackups(dir: string): Promise<string[]> {
  try {
    const names = await readdir(dir);
    const toPrune = selectBackupsToPrune(names);
    for (const name of toPrune) {
      try {
        await unlink(path.join(dir, name));
      } catch {
        // Best effort — a failed prune must never fail the backup itself.
      }
    }
    return toPrune;
  } catch {
    return [];
  }
}

let backupRunning = false;

export interface CreateBackupResult {
  success: true;
  filename: string;
  sizeBytes: number;
  pruned: string[];
}

export async function createDatabaseBackup(): Promise<CreateBackupResult | { success: false; error: string }> {
  const unavailable = backupUnavailableReason(process.env);
  if (unavailable) return { success: false, error: unavailable };
  if (backupRunning) {
    return { success: false, error: "A backup is already running. Try again in a minute." };
  }
  backupRunning = true;
  try {
    const connection = parseDatabaseUrl(process.env.DATABASE_URL);
    const dir = backupsRoot();
    await mkdir(dir, { recursive: true });
    try {
      await chmod(dir, 0o700);
    } catch {
      // Windows and some shared hosts do not support chmod — best effort only.
    }

    const filename = buildBackupFilename();
    const finalPath = path.join(dir, filename);
    const tmpPath = `${finalPath}.tmp`;

    const dumped = await runDump(connection, tmpPath);
    if (!dumped.ok) {
      await rm(tmpPath, { force: true });
      return { success: false, error: dumped.error };
    }

    await rename(tmpPath, finalPath);
    try {
      await chmod(finalPath, 0o600);
    } catch {
      // Best effort only.
    }
    const sizeBytes = (await stat(finalPath)).size;
    const pruned = await pruneOldBackups(dir);
    return { success: true, filename, sizeBytes, pruned };
  } catch (error) {
    const raw = error instanceof Error ? error.message : "Failed to create the backup.";
    const secrets = [process.cwd()];
    return { success: false, error: sanitizeBackupError(raw, secrets) };
  } finally {
    backupRunning = false;
  }
}

/** Newest first. A missing/empty backups folder is simply an empty list. */
export async function listDatabaseBackups(): Promise<BackupFileInfo[]> {
  const dir = backupsRoot();
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return [];
  }
  const infos: BackupFileInfo[] = [];
  for (const name of names.filter(isValidBackupFilename).sort().reverse()) {
    try {
      const info = await stat(path.join(dir, name));
      if (info.isFile()) {
        infos.push({ filename: name, sizeBytes: info.size, createdAt: info.mtime.toISOString() });
      }
    } catch {
      // A file that disappeared between readdir and stat is skipped.
    }
  }
  return infos;
}

/** Validates the filename and resolves it inside the backups folder. */
export function resolveBackupFile(filename: string): { ok: true; filePath: string } | { ok: false; error: string } {
  if (!isValidBackupFilename(filename)) return { ok: false, error: "Invalid backup filename." };
  const dir = backupsRoot();
  const filePath = path.join(dir, filename);
  if (!filePath.startsWith(`${dir}${path.sep}`)) return { ok: false, error: "Invalid backup filename." };
  return { ok: true, filePath };
}

export async function deleteDatabaseBackup(filename: string): Promise<{ success: true } | { success: false; error: string }> {
  const resolved = resolveBackupFile(filename);
  if (!resolved.ok) return { success: false, error: resolved.error };
  try {
    await unlink(resolved.filePath);
    return { success: true };
  } catch {
    return { success: false, error: "Backup not found." };
  }
}
