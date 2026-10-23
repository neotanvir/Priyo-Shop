// Scheduled database backup (cPanel → Cron Jobs, daily at 03:00):
//   /usr/local/bin/node /home/USER/priyo-shop/scripts/ops/backup-db.mjs
// Same creation + retention logic as the admin Backups page (src/lib/backup/), without the web
// layer. Credentials come from the project's own .env and travel only through the child's
// environment (MYSQL_PWD); nothing secret is printed.
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import fs from "node:fs";
import path from "node:path";
import { createGzip } from "node:zlib";
import nextEnv from "@next/env";

const RETENTION = 14;
const TIMEOUT_MS = 120_000;
const NAME_PATTERN = /^priyo-backup-\d{8}-\d{6}\.sql\.gz$/;

nextEnv.loadEnvConfig(process.cwd());

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!process.env.DATABASE_URL) fail("DATABASE_URL is not set.");

let url;
try {
  url = new URL(process.env.DATABASE_URL);
} catch {
  fail("DATABASE_URL is not valid.");
}
const database = url.pathname.slice(1);
if (!url.hostname || !url.username || !database) fail("DATABASE_URL is not valid.");

const dir = path.join(process.cwd(), "backups");
fs.mkdirSync(dir, { recursive: true });

function pad(value) {
  return String(value).padStart(2, "0");
}
const now = new Date();
const filename = `priyo-backup-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.sql.gz`;
const finalPath = path.join(dir, filename);
const tmpPath = `${finalPath}.tmp`;

const exe = process.platform === "win32" ? ".exe" : "";
const configured = process.env.MARIADB_BIN?.trim();
const dumpCandidates = configured
  ? [
      /mariadb-dump(\.exe)?$|mysqldump(\.exe)?$/.test(configured)
        ? configured
        : path.join(configured, `mariadb-dump${exe}`),
      `mariadb-dump${exe}`,
      `mysqldump${exe}`,
    ]
  : process.platform === "win32"
    ? [
        `mariadb-dump${exe}`,
        `mysqldump${exe}`,
        // Local development convenience (same defaults as scripts/ops/backup-local-db.mjs);
        // on the live host the tools sit in /usr/bin and PATH lookup finds them.
        path.join("C:\\Program Files\\MariaDB 11.4\\bin", `mariadb-dump${exe}`),
        path.join("C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin", `mariadb-dump${exe}`),
      ]
    : [`mariadb-dump${exe}`, `mysqldump${exe}`];

const args = [
  "-h",
  url.hostname,
  "-P",
  url.port || "3306",
  "-u",
  decodeURIComponent(url.username),
  "--single-transaction",
  "--skip-lock-tables",
  "--default-character-set=utf8mb4",
  database,
];

function tryDump(binary) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(binary, args, {
        env: { ...process.env, MYSQL_PWD: decodeURIComponent(url.password) },
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch {
      resolve({ ok: false, notFound: true });
      return;
    }
    const out = createWriteStream(tmpPath, { mode: 0o600 });
    let stderr = "";
    let timedOut = false;
    let writeFailed = false;
    let childClosed = false;
    let childCode = null;
    let outFinished = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, TIMEOUT_MS);

    child.stdout.pipe(createGzip()).pipe(out);
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });

    function settle() {
      if (!childClosed || !outFinished) return;
      clearTimeout(timer);
      if (timedOut) resolve({ ok: false, error: "timed out after 120 seconds" });
      else if (writeFailed) resolve({ ok: false, error: "could not write the backup file" });
      else if (childCode === 0) resolve({ ok: true });
      else {
        const secrets = [url.password, url.username, url.hostname, database, process.cwd()].map((s) =>
          decodeURIComponent(String(s)),
        );
        let text = (stderr.split("\n").find((line) => line.trim() !== "") || "").trim();
        for (const secret of secrets) text = text.split(secret).join("[redacted]");
        resolve({ ok: false, error: text.slice(0, 200) || "dump failed" });
      }
    }

    child.on("error", (error) => {
      childClosed = true;
      writeFailed = true;
      outFinished = true;
      clearTimeout(timer);
      out.destroy();
      resolve({ ok: false, notFound: error.code === "ENOENT", error: "" });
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

let dumped = { ok: false, notFound: true, error: "" };
for (const binary of dumpCandidates) {
  dumped = await tryDump(binary);
  if (dumped.ok || !dumped.notFound) break;
}
if (!dumped.ok) {
  try {
    fs.rmSync(tmpPath, { force: true });
  } catch {}
  fail(dumped.notFound ? "no database dump tool found (mariadb-dump or mysqldump)" : `dump failed: ${dumped.error}`);
}

fs.renameSync(tmpPath, finalPath);
const size = fs.statSync(finalPath).size;

// Retention: keep the newest RETENTION backup files, delete older ones (foreign files untouched).
const names = fs
  .readdirSync(dir)
  .filter((name) => NAME_PATTERN.test(name))
  .sort();
for (const old of names.slice(0, Math.max(0, names.length - RETENTION))) {
  try {
    fs.unlinkSync(path.join(dir, old));
  } catch {}
}

console.log(`backup: ${filename} ${size} bytes`);
