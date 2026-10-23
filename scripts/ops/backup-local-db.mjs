// Backs up the LOCAL development database to backups/ (git-ignored): node scripts/ops/backup-local-db.mjs. Credentials are read from the
// project's own .env and passed through the environment; nothing secret is printed.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const url = new URL(process.env.DATABASE_URL);
if (!["127.0.0.1", "localhost", "::1"].includes(url.hostname)) {
  console.error("Refusing: DATABASE_URL is not a local host.");
  process.exit(2);
}
const db = url.pathname.slice(1);
const dir = path.join(process.cwd(), "backups");
fs.mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
const out = path.join(dir, `local-${db}-${stamp}.sql`);

// Override the folder with MARIADB_BIN if MariaDB/MySQL is installed elsewhere.
const dump = path.join(process.env.MARIADB_BIN || "C:\\Program Files\\MariaDB 11.4\\bin", "mariadb-dump.exe");
const result = spawnSync(
  dump,
  ["-h", url.hostname, "-P", url.port || "3306", "-u", decodeURIComponent(url.username), "--single-transaction", "--routines", "--default-character-set=utf8mb4", "--result-file=" + out, db],
  { env: { ...process.env, MYSQL_PWD: decodeURIComponent(url.password) }, encoding: "utf8" },
);
if (result.status !== 0) {
  console.error("dump failed:", (result.stderr || "").split("\n")[0]);
  process.exit(1);
}
const size = fs.statSync(out).size;
const text = fs.readFileSync(out, "utf8");
console.log("backup:", path.relative(process.cwd(), out), size, "bytes");
console.log("tables:", (text.match(/^CREATE TABLE/gm) || []).length, "| ends with dump-completed marker:", /-- Dump completed/.test(text));
