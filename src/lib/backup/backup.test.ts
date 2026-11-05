import assert from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  BACKUP_FILENAME_PATTERN,
  BACKUP_RETENTION,
  buildBackupFilename,
  buildDumpArgs,
  isValidBackupFilename,
  parseDatabaseUrl,
  backupUnavailableReason,
  sanitizeBackupError,
  selectBackupsToPrune,
} from "./backupFiles";

/** Admin backup system: filenames, retention, secret hygiene and wiring. */
export function runBackupTests() {
  console.log("=== ADMIN BACKUP SYSTEM TESTS ===");

  // 1. Filename validation: exact shape only — no traversal, no separators, no wrong extension.
  {
    assert.ok(isValidBackupFilename("priyo-backup-20261024-013000.sql.gz"));
    assert.ok(BACKUP_FILENAME_PATTERN.test(buildBackupFilename()));
    for (const bad of [
      "../priyo-backup-20261024-013000.sql.gz",
      "priyo-backup-20261024-013000.sql.gz/../../x",
      "/etc/priyo-backup-20261024-013000.sql.gz",
      "C:\\priyo-backup-20261024-013000.sql.gz",
      "priyo-backup-20261024-013000.sql",
      "priyo-backup-20261024-013000.gz",
      "priyo-backup-2026102a-013000.sql.gz",
      "priyo-backup-20261024-01300.sql.gz",
      "local-priyo-shop-20261024-0130.sql",
      "priyo-backup-20261024-013000.sql.gz.tmp",
      "",
      ".",
      "..",
    ]) {
      assert.ok(!isValidBackupFilename(bad), `must be rejected: ${bad}`);
    }
    console.log("  ✅ PASS: 1. only priyo-backup-YYYYMMDD-HHmmss.sql.gz is a valid backup name");
  }

  // 2. Retention: keep the newest 14, prune older ones, never touch foreign files.
  {
    const stamps = Array.from({ length: 20 }, (_, i) => String(i).padStart(2, "0"));
    const files = stamps.map((s) => `priyo-backup-20261001-0000${s}.sql.gz`);
    const mixed = [...files, "local-priyo-shop-20261023-2359.sql", "notes.txt", "priyo-backup-bad.gz", "sub"];
    const pruned = selectBackupsToPrune(mixed);
    assert.strictEqual(pruned.length, 20 - BACKUP_RETENTION);
    assert.deepStrictEqual(
      pruned,
      stamps.slice(0, 6).map((s) => `priyo-backup-20261001-0000${s}.sql.gz`),
      "the oldest six are pruned, newest 14 kept",
    );
    assert.ok(pruned.every((name) => !name.includes("local") && !name.includes("notes") && name !== "sub"), "foreign files are never pruned");
    assert.deepStrictEqual(selectBackupsToPrune(files.slice(0, 14)), [], "exactly 14 files = nothing pruned");
    assert.deepStrictEqual(selectBackupsToPrune([]), []);
    console.log("  ✅ PASS: 2. retention keeps the newest 14 and ignores foreign files");
  }

  // 3. The password never reaches the command line; the dump flags are exactly the safe set.
  {
    const connection = parseDatabaseUrl("mysql://priyo:p%40ss%20word@10.0.0.9:3307/bytemart_priyoshop");
    assert.strictEqual(connection.user, "priyo");
    assert.strictEqual(connection.password, "p@ss word");
    assert.strictEqual(connection.host, "10.0.0.9");
    assert.strictEqual(connection.port, "3307");
    assert.strictEqual(connection.database, "bytemart_priyoshop");

    const args = buildDumpArgs(connection);
    assert.deepStrictEqual(args, [
      "-h", "10.0.0.9",
      "-P", "3307",
      "-u", "priyo",
      "--single-transaction",
      "--skip-lock-tables",
      "--default-character-set=utf8mb4",
      "bytemart_priyoshop",
    ]);
    assert.ok(!args.includes(connection.password), "the password is never a command-line argument");
    assert.ok(!args.join(" ").includes("p@ss"), "no password fragment appears in the joined command");

    for (const bad of [undefined, "", "not a url", "mysql://hostonly/db-no-user"]) {
      assert.throws(() => parseDatabaseUrl(bad), (error: Error) => !error.message.includes("p@ss"), "clean errors never echo credentials");
    }
    console.log("  ✅ PASS: 3. password travels only through the environment; dump flags are the safe set");
  }

  // 4. Sanitised errors: no host, user, password, database or paths survive.
  {
    const secrets = ["p@ss word", "priyo", "10.0.0.9", "bytemart_priyoshop", "/home/bytemart/app"];
    const raw = "mysqldump: Got error: 1045: \"Access denied for user 'priyo'@'10.0.0.9'\" when trying to connect at /home/bytemart/app/x";
    const clean = sanitizeBackupError(raw, secrets);
    for (const secret of secrets) {
      assert.ok(!clean.includes(secret), `must be redacted: ${secret}`);
    }
    assert.ok(clean.includes("[redacted]"));
    assert.strictEqual(
      sanitizeBackupError("", secrets),
      "The database dump failed.",
      "empty stderr becomes a clean generic message",
    );
    assert.ok(sanitizeBackupError(`${"x".repeat(300)}`, []).length <= 200, "the message is capped");
    console.log("  ✅ PASS: 4. sanitised errors contain no host, user, password, database or paths");
  }

  // 5. Wiring: server-only core outside public/, SUPER_ADMIN guard on every entry point, git-ignored folder.
  {
    const read = (...parts: string[]) => readFileSync(path.join(process.cwd(), ...parts), "utf8");
    const core = read("src", "lib", "backup", "core.ts");
    assert.ok(core.includes('import "server-only"'), "the backup core is server-only");
    assert.ok(core.includes('path.join(process.cwd(), "backups")'), "backups live at the project root");
    assert.ok(!core.includes('join(process.cwd(), "public"), "backups"') && !/"public", "backups"/.test(core), "never under public/");
    const coreWithoutComments = core.replace(/\/\*[\s\S]*?\*\//g, "");
    const mysqlPwdUses = coreWithoutComments.match(/MYSQL_PWD/g) ?? [];
    assert.strictEqual(mysqlPwdUses.length, 1, "MYSQL_PWD appears exactly once in code — in the child env");
    assert.ok(/env: \{ \.\.\.process\.env, MYSQL_PWD: connection\.password \}/.test(core), "the password goes through the child's environment only");

    const actions = read("src", "app", "actions", "admin", "backupActions.ts");
    assert.strictEqual((actions.match(/requireRole\(\["SUPER_ADMIN"\]\)/g) ?? []).length, 3, "all three actions are SUPER_ADMIN-only");

    const route = read("src", "app", "api", "admin", "backups", "[filename]", "route.ts");
    assert.ok(route.includes('requireRole(["SUPER_ADMIN"])'), "the download route is SUPER_ADMIN-only");
    assert.ok(route.includes("attachment"), "downloads are attachments, not inline");

    const gitignore = read(".gitignore");
    assert.ok(/^\/backups\/$/m.test(gitignore), "the root backups/ folder is git-ignored");

    const cron = read("scripts", "ops", "backup-db.mjs");
    assert.ok(cron.includes("MYSQL_PWD") && !/args\.push\(.*password/i.test(cron), "the cron script also keeps the password out of argv");
    console.log("  ✅ PASS: 5. server-only core outside public/, every entry SUPER_ADMIN-guarded, folder ignored");
  }

  // 6. Serverless hosting: say plainly that a backup cannot run, never fail obscurely.
  {
    assert.strictEqual(backupUnavailableReason({}), null, "a normal host can back up");
    assert.strictEqual(backupUnavailableReason({ VERCEL: "" }), null, "an empty VERCEL value is not Vercel");
    const reason = backupUnavailableReason({ VERCEL: "1" });
    assert.ok(reason && /database host/i.test(reason), "Vercel gets an explanation that points at the database host");
    assert.ok(!/mysql|password|@/.test(reason ?? ""), "the message leaks nothing");
    const core = readFileSync(path.join(process.cwd(), "src", "lib", "backup", "core.ts"), "utf8");
    const guard = core.indexOf("backupUnavailableReason(process.env)");
    assert.ok(guard > -1 && guard < core.indexOf("mkdir(dir"), "the guard runs before anything touches the disk");
    console.log("  ✅ PASS: 6. creating a backup on a serverless host returns a plain explanation, before touching the disk");
  }
}
