# Backup and rollback

Status: written 2026-10-23. **Nothing here has been exercised yet** — no restore has been tested and no
scheduled backup exists. Treat the first real backup and restore drill as an open task (see
`docs/release-checklist.md`, item 2).

## What needs protecting

| Data | Where it lives | Backed up by |
| --- | --- | --- |
| Orders, customers, products, categories, settings (including the homepage slider) | MySQL database `bytemart_priyoshop` on the host | Database export (below). Hostever's plan advertises 7 days of daily data backup; whether a single database can be restored from it is **unverified** — ask Hostever. |
| Product, slide and media images | Cloudinary (the database stores only their URLs) | Cloudinary; nothing to do on the server. Keep the Cloudinary account's recovery details safe. |
| Application code | GitHub `neotanvir/Priyo-Shop` | Git history; every deployed commit passed CI. |
| Secrets (`.env` on the server: database URL, auth secret, SMTP and Cloudinary keys) | Server only, mode 600 | **Not in Git.** Keep an owner-held copy in a password manager so the site can be rebuilt. |

## Database backup (owner, no secrets typed into chat)

Easiest, no credentials in any command: cPanel → **Backup Wizard** or **phpMyAdmin → Export** for
`bytemart_priyoshop` (Quick, SQL format). Download the `.sql` file and store it off the server.

Do this:

- before any release that changes the schema (`prisma migrate deploy`),
- before bulk product or price edits,
- weekly while orders are being taken.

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

## Restore drill (to do)

1. Export the production database.
2. Import it into a **throw-away** database (never the production one, never a Bitoron database).
3. Start the app against it locally or on staging and open the admin orders page.
4. Record the result in `DEPLOYMENT_STATUS.md`.
