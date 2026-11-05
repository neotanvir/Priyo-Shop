/**
 * Pure helpers for the admin backup system (no I/O — safe to unit-test).
 *
 * The database dump itself lives in `core.ts` (server-only); everything here is
 * filename handling, retention planning, dump-argument building and error
 * scrubbing, so the regression suite can prove the password never reaches a
 * command line and that filenames cannot traverse paths.
 */

/** Backup files are exactly `priyo-backup-YYYYMMDD-HHmmss.sql.gz` — nothing else is ever touched. */
export const BACKUP_FILENAME_PATTERN = /^priyo-backup-\d{8}-\d{6}\.sql\.gz$/;

export const BACKUP_RETENTION = 14;

export interface BackupConnection {
  host: string;
  port: string;
  user: string;
  password: string;
  database: string;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** `priyo-backup-YYYYMMDD-HHmmss.sql.gz` in the server's local time (the name sorts by age). */
export function buildBackupFilename(date = new Date()): string {
  const datePart = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const timePart = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `priyo-backup-${datePart}-${timePart}.sql.gz`;
}

/** Strict check used by list/download/delete: no separators, no traversal, exact shape. */
export function isValidBackupFilename(name: string): boolean {
  return BACKUP_FILENAME_PATTERN.test(name);
}

/**
 * The mariadb-dump arguments. The password is deliberately absent: it travels
 * only through the child's environment (`MYSQL_PWD`), never the command line.
 */
export function buildDumpArgs(connection: BackupConnection): string[] {
  return [
    "-h",
    connection.host,
    "-P",
    connection.port,
    "-u",
    connection.user,
    "--single-transaction",
    "--skip-lock-tables",
    "--default-character-set=utf8mb4",
    connection.database,
  ];
}

/** Parses a `mysql://` URL into the pieces the dump needs. Throws clean errors — never the URL. */
export function parseDatabaseUrl(raw: string | undefined): BackupConnection {
  if (!raw) throw new Error("The database URL is not configured.");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("The database URL is not configured correctly.");
  }
  const database = url.pathname.slice(1);
  if (!url.hostname || !url.username || !database) {
    throw new Error("The database URL is not configured correctly.");
  }
  return {
    host: url.hostname,
    port: url.port || "3306",
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
  };
}

/** Names to delete so only the newest `keep` remain. Foreign files are never considered. */
export function selectBackupsToPrune(filenames: readonly string[], keep = BACKUP_RETENTION): string[] {
  const backups = filenames.filter(isValidBackupFilename).sort();
  return backups.slice(0, Math.max(0, backups.length - keep));
}

/**
 * Why a dump cannot run here, or null when it can. A serverless host has no
 * dump binary and no persistent disk, so the one-click backup would fail with a
 * confusing "binary not found" or a read-only-filesystem error. Say so plainly
 * and point at the place where backups actually belong: the database host.
 */
export function backupUnavailableReason(env: Record<string, string | undefined>): string | null {
  if (env.VERCEL) {
    return "Backups cannot be created from this hosting (no database tools, no persistent disk). Take them on the database host instead — see docs/backup-and-rollback.md.";
  }
  return null;
}

/** One clean error line from dump output: every secret (password, host, user, db, paths) becomes [redacted]. */
export function sanitizeBackupError(raw: string, secrets: Iterable<string>): string {
  let text = (raw.split("\n").find((line) => line.trim() !== "") ?? "").trim();
  for (const secret of secrets) {
    if (secret) text = text.split(secret).join("[redacted]");
  }
  return text.slice(0, 200) || "The database dump failed.";
}
