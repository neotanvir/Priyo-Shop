// Imports CONTENT tables from a phpMyAdmin/mysqldump SQL export (taken from the live site) into the
// LOCAL development database. Only INSERT statements for the whitelisted tables are used; every other
// statement (DROP/CREATE/ALTER, other tables, users, orders...) is ignored. Run with --dry-run first.
//   node scripts/ops/import-live-content.mjs backups/<live-export>.sql [--dry-run]
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";

const CONTENT_TABLES = [
  "Category", "Brand", "MediaFolder", "MediaAsset", "Product", "ProductImage", "ProductVariant",
  "Inventory", "HomepageProductPlacement", "Coupon", "SystemSetting", "EmailTemplate",
];

const files = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const dry = process.argv.includes("--dry-run");
if (files.length === 0 || files.some((name) => !fs.existsSync(name))) {
  console.error("usage: node scripts/ops/import-live-content.mjs <export.sql> [<more.sql> ...] [--dry-run]");
  process.exit(2);
}

nextEnv.loadEnvConfig(process.cwd());
const url = new URL(process.env.DATABASE_URL);
if (!["127.0.0.1", "localhost", "::1"].includes(url.hostname)) {
  console.error("Refusing: DATABASE_URL is not a local host.");
  process.exit(2);
}
const db = url.pathname.slice(1);

// Split SQL into statements, respecting quoted strings and comments.
function splitStatements(sql) {
  const out = [];
  let cur = "";
  let quote = null;
  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    if (quote) {
      cur += ch;
      if (ch === "\\" && quote !== "`") {
        cur += sql[i + 1] ?? "";
        i += 1;
      } else if (ch === quote) {
        if (sql[i + 1] === quote) {
          cur += quote;
          i += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }
    if (ch === "-" && sql[i + 1] === "-" && (sql[i + 2] === " " || sql[i + 2] === "\n" || sql[i + 2] === "\r")) {
      while (i < sql.length && sql[i] !== "\n") i += 1;
      continue;
    }
    if (ch === "#" && cur.trim() === "") {
      while (i < sql.length && sql[i] !== "\n") i += 1;
      continue;
    }
    if (ch === "/" && sql[i + 1] === "*") {
      const end = sql.indexOf("*/", i + 2);
      i = end === -1 ? sql.length : end + 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === ";") {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const statements = files.flatMap((name) => splitStatements(fs.readFileSync(name, "utf8")));
const kept = [];
const counts = {};
const ignored = {};
for (const statement of statements) {
  const match = /^INSERT\s+(?:IGNORE\s+)?INTO\s+`?([A-Za-z_]+)`?/i.exec(statement);
  // Windows MariaDB lower-cases table names while the Linux host keeps the Prisma model names.
  const table = match ? CONTENT_TABLES.find((name) => name.toLowerCase() === match[1].toLowerCase()) : undefined;
  if (match && table) {
    kept.push(statement);
    const rows = (statement.match(/\),\s*\(/g) || []).length + 1;
    counts[table] = (counts[table] || 0) + rows;
  } else {
    const key = match ? `INSERT ${match[1]}` : statement.split(/\s+/).slice(0, 2).join(" ").toUpperCase();
    ignored[key] = (ignored[key] || 0) + 1;
  }
}

console.log("rows to import per content table:", JSON.stringify(counts));
console.log("ignored statements:", JSON.stringify(ignored));
const missing = CONTENT_TABLES.filter((table) => !counts[table]);
if (missing.length) console.log("tables with no rows in the export (they will be emptied locally):", missing.join(", "));
if (!counts.Product || !counts.Category) {
  console.error("Refusing: the export has no Category or Product rows.");
  process.exit(1);
}
if (dry) {
  console.log("dry run only; nothing changed");
  process.exit(0);
}

const tables = CONTENT_TABLES.map((table) => "`" + table + "`");
const script = [
  "SET NAMES utf8mb4;",
  "SET FOREIGN_KEY_CHECKS=0;",
  "START TRANSACTION;",
  ...[...tables].reverse().map((table) => `DELETE FROM ${table};`),
  ...kept.map((statement) => statement + ";"),
  // The owner's real order-notification addresses must not receive local test mail.
  "DELETE FROM `SystemSetting` WHERE `key` = 'order_notification_receiver_emails';",
  "COMMIT;",
  "SET FOREIGN_KEY_CHECKS=1;",
  "",
].join("\n");

// Override the folder with MARIADB_BIN if MariaDB/MySQL is installed elsewhere.
const client = path.join(process.env.MARIADB_BIN || "C:\\Program Files\\MariaDB 11.4\\bin", "mariadb.exe");
const result = spawnSync(
  client,
  ["-h", url.hostname, "-P", url.port || "3306", "-u", decodeURIComponent(url.username), "--default-character-set=utf8mb4", db],
  { input: script, env: { ...process.env, MYSQL_PWD: decodeURIComponent(url.password) }, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
);
if (result.status !== 0) {
  console.error("import failed (transaction rolled back):", (result.stderr || "").split("\n")[0]);
  process.exit(1);
}
console.log("import done into local database", db);
