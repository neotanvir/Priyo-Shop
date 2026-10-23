# Backup and rollback

Status: written 2026-10-23, updated 2026-10-24 (dashboard backups, T-010). **No restore has been
exercised yet**, and the daily cron line below is not yet added on the host — treat the first real
restore drill as an open task (see `docs/release-checklist.md`, item 2).

## What needs protecting

| Data | Where it lives | Backed up by |
| --- | --- | --- |
| Orders, customers, products, categories, settings (including the homepage slider) | MySQL database `bytemart_priyoshop` on the host | Database export (below). Hostever's plan advertises 7 days of daily data backup; whether a single database can be restored from it is **unverified** — ask Hostever. |
| Product, slide and media images | Cloudinary (the database stores only their URLs) | Cloudinary; nothing to do on the server. Keep the Cloudinary account's recovery details safe. |
| Application code | GitHub `neotanvir/Priyo-Shop` | Git history; every deployed commit passed CI. |
| Secrets (`.env` on the server: database URL, auth secret, SMTP and Cloudinary keys) | Server only, mode 600 | **Not in Git.** Keep an owner-held copy in a password manager so the site can be rebuilt. |

## Database backup

Two ways — the dashboard (recommended) and cPanel's own export.

### From the dashboard (T-010)

Admin → Settings → **Backups** (super admin only) lists the gzipped database backups kept on the
server in `backups/` (git-ignored; the newest 14 files are kept, older ones are deleted
automatically). Buttons: **Create backup now**, **Download** and **Delete**. A yellow warning
appears when the newest backup is older than 7 days. **Images are not part of these backups** —
they live in Cloudinary; the database stores only their URLs.

Each backup runs `mariadb-dump --single-transaction --skip-lock-tables --default-character-set=utf8mb4`
(falls back to `mysqldump`; `MARIADB_BIN` can point at the tools' folder), streams the dump through
gzip into `backups/priyo-backup-YYYYMMDD-HHmmss.sql.gz` (folder 0700, file 0600 where the OS
allows), has a 120 s limit and never runs twice at once. The database password travels only through
the child's environment (`MYSQL_PWD`) — never on a command line, never in an error message, never
in the UI. Every create, download and delete is written to the audit log.

### Daily cron (cPanel → Cron Jobs)

Add once, 03:00 server time (the live host uses the nodevenv node; the script reads `.env` and writes `backups/` relative to the app folder, so the line must `cd` there first). This exact line is installed on the live host since 2026-10-24:

```
0 3 * * * cd /home/bytemart/priyo-shop && TOKIO_WORKER_THREADS=2 /home/bytemart/nodevenv/priyo-shop/22/bin/node scripts/ops/backup-db.mjs >> /home/bytemart/priyo-shop/tmp/backup-cron.log 2>&1
```

The script does the same dump + gzip + retention as the button and prints one line
(`backup: <name> <size> bytes`). Local test run: `node scripts/ops/backup-db.mjs` (set `MARIADB_BIN`
if MariaDB is not in `C:\Program Files\MariaDB 11.4\bin`).

### Still useful: cPanel's own export

cPanel → **Backup Wizard** or **phpMyAdmin → Export** for `bytemart_priyoshop` (Quick, SQL) — no
credentials in any command. Use it before schema-changing releases (`prisma migrate deploy`) and
before bulk product or price edits, and weekly while orders are being taken.

Never commit a database dump. Never copy the local demo database to production.

## Rolling back a deploy

The current deploy (see `docs/deployment-cpanel.md`) extracts a `git archive` over the app folder and rebuilds
`.next`. To make rollback possible, **before building** keep the previous build and note the previous commit:

```bash
cd /home/bytemart/priyo-shop && cp -a .next .next.prev
```

If the new release misbehaves:

1. Restore the previous build: `rm -rf .next && mv .next.prev .next`.
2. Restore the previous source: on your PC run `git archive --format=tar.gz -o previous.tgz <previous-commit>`,
   `scp` it to the server and extract it over the app folder (same steps as a deploy, without the build).
3. `touch tmp/restart.txt`, then check `/api/version` shows the previous commit and the page statuses.
4. Check the `lsnode` instance count and `ps -u bytemart -L | wc -l` (limit 120) as for any deploy.

Delete `.next.prev` once the new release has proved itself (it costs disk and inodes).

A release that changed the database schema cannot be rolled back by code alone: restore the pre-release
database export first (and tell Hostever's support if the restore needs their tools).

## Copying live content to your local database

Code and content are separate: a deploy never changes the live database, and the local database only has what
you put in it. To make the local site show what the live site shows (products, categories, images, settings),
copy the live **content tables** into the **local** database. Never the other way round.

1. Back up the local database first: `node scripts/ops/backup-local-db.mjs` (writes to `backups/`, which Git ignores).
2. Live: cPanel > phpMyAdmin > `bytemart_priyoshop` > Export > SQL. The export may contain customers, sessions and
   logs; keep it in `backups/` only and delete it after the import.
3. Preview: `node scripts/ops/import-live-content.mjs backups/<export>.sql --dry-run` lists the row counts it would import.
4. Import: the same command without `--dry-run`. Only these tables are touched: Category, Brand, MediaFolder,
   MediaAsset, Product, ProductImage, ProductVariant, Inventory, HomepageProductPlacement, Coupon, SystemSetting,
   EmailTemplate. Users, orders, addresses, sessions and logs are ignored, and the live order-notification
   addresses are removed again so local test mail cannot reach real inboxes. The import runs in one transaction
   and refuses a non-local `DATABASE_URL`.
5. Local orders that reference products which no longer exist can look incomplete in the local admin; that is
   expected and only affects the local database.

Set `MARIADB_BIN` if MariaDB/MySQL is not installed in `C:\Program Files\MariaDB 11.4\bin`.

## Restore drill

**Restoring overwrites all current data** — there is intentionally no restore button. Practise on a
throw-away database first; never the production one.

1. Admin → Settings → Backups → **Download** the wanted `.sql.gz` (or copy it off the server).
2. Restore into an **empty** database from a shell:
   `gunzip < priyo-backup-YYYYMMDD-HHmmss.sql.gz | mariadb -u USER -p TARGET_DB`
   — or, with no shell, phpMyAdmin on the target database → Import → choose the `.sql.gz`.
3. Point the app at the restored database (`DATABASE_URL` in `.env`), restart
   (`touch tmp/restart.txt`), and open the admin orders page.
4. Record the result in `DEPLOYMENT_STATUS.md`. After a schema-changing release, deploy the
   matching code version before restoring its backup.
