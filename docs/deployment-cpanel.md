# cPanel deployment (Node.js 22, Passenger)

Nothing has been deployed and no migration has been run against any cPanel
database. This is the procedure to follow, in order. Do not skip step 1.

## Files that make this work

| File | Purpose |
| --- | --- |
| `server.js` | Passenger startup file. Boots the production Next.js build and listens on `PORT`. |
| `scripts/check-env.mjs` (`npm run check:env`) | Fails fast if `DATABASE_URL` is not `mysql://`, secrets are short, or URLs are not `https://`. Never prints secrets. |
| `prisma/migrations/20261020000000_init/` | MySQL baseline migration (DDL only). |
| `prisma/seed.ts` (`npm run db:seed`) | Roles, 2 categories, labelled demo products, optional admin. |
| `.env.example` | Variable template. The real `.env` is never committed. |

## 1. Test the migration and seed safely first (before touching the real database)

Use a throw-away database, never the production one and never a Bitoron database:

1. In cPanel → MySQL® Databases create `<account>_priyo_test` and a separate user with access to that database only.
2. On the server (or any machine with MySQL 8 / MariaDB 10.6+), set `DATABASE_URL` to the test database and run:
   ```bash
   npx prisma migrate deploy      # should create 38 tables, no errors
   npm run db:seed                # should print "Seed complete"
   npm run db:seed                # run twice: must be idempotent
   ```
3. Confirm with phpMyAdmin: tables exist, `Category` has 2 rows, `Product` has 10 demo rows, `Inventory` rows exist.
4. Start the app against the test database and exercise: `/products` (filters: colour, price, in-stock; sort), `/collections/under-500`, add to cart, a cash-on-delivery checkout (this runs the raw inventory `UPDATE` and the transaction), admin login, edit a product.
5. Only when all of that passes, drop the test database and repeat steps 3–6 below for the real one.

## 2. Collect from cPanel

- [ ] Node.js 22.x available in *Setup Node.js App* (the plan assumes 22.23.3).
- [ ] MySQL ≥ 8.0 / MariaDB ≥ 10.6; database host (usually `localhost`), name, user.
- [ ] SSH / Terminal access, or the app's "Run NPM Install" button plus a way to run `npx prisma …`.
- [ ] Memory limit sufficient for `next build` (≈1 GB). If the build is killed, build on another Linux machine and upload `.next/` plus `node_modules`.
- [ ] `priyo-shop.xyz` DNS pointed at the host; AutoSSL certificate issued.
- [ ] SMTP mailbox credentials (optional but recommended: password reset, order mail).

## 3. Deploy

1. Get the code onto the server (git clone of `neotanvir/Priyo-Shop` `main`, or upload a zip). Keep it **outside** `public_html`.
2. *Setup Node.js App* → Create Application:
   - Node.js version: 22.x
   - Application mode: Production
   - Application root: the folder from step 1
   - Application URL: `priyo-shop.xyz`
   - Application startup file: `server.js`
3. Add environment variables in the same screen (names only here — never commit values):
   `DATABASE_URL`, `BETTER_AUTH_SECRET` (`openssl rand -hex 32`), `BETTER_AUTH_URL=https://priyo-shop.xyz`,
   `NEXT_PUBLIC_SITE_URL=https://priyo-shop.xyz`, `NODE_ENV=production`, and optionally `SMTP_*`, `CLOUDINARY_*`.
   `NEXT_PUBLIC_SITE_URL` must be set **before** the build.
4. In the app's virtual-environment shell (the command shown at the top of the Node.js App page):
   ```bash
   cd <application root>
   npm ci --include=dev        # cPanel's npm omits devDependencies by default; the build needs them
   npm run check:env
   npx prisma migrate deploy
   SEED_ADMIN_EMAIL="<your email>" SEED_ADMIN_PASSWORD="<strong password>" npm run db:seed
   NEXT_BUILD_CPUS=1 RAYON_NUM_THREADS=2 TOKIO_WORKER_THREADS=2 npm run build
   ```
   (`npm ci` runs `prisma generate` via `postinstall`.)

   **Thread cap:** `server.js` sets `TOKIO_WORKER_THREADS=2` for the running app (Prisma otherwise opens one worker thread per visible CPU core, 48 on the Hostever server, and CloudLinux counts every thread toward the process limit). To change it, set `TOKIO_WORKER_THREADS` in the cPanel app's environment variables; a `.env` value does not override the default. The standalone CI artifact uses Next's generated `server.js`, so its future start wrapper must set the same variable.

   **Build commit:** the commit shown by `/api/version` and the `X-Priyo-Commit` header is fixed at **build** time. A build without a `.git` folder (an uploaded copy) reports `unknown` unless you prefix the build with `PRIYO_BUILD_COMMIT=<short sha>`. The running server never runs `git` to find it. CI builds take it from `GITHUB_SHA` automatically.

   **Verified on the target server (CloudLinux, Node 22.23.3, MariaDB 11.4):** a plain `npm run build`
   fails there with Turbopack "thread pool" and `spawn … EAGAIN` errors because the account's thread/process
   limits are far below the visible CPU count. The three variables above fix it (build ≈ 1 min).
   Also set the database default charset once: `ALTER DATABASE <db> CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
   (the tables themselves are created as utf8mb4 by the migration).
5. Press **Restart** in the Node.js App page.
6. Smoke test: `https://priyo-shop.xyz/api/version` returns `{"status":"online",…}`, then the homepage, `/products`, a COD order, `/admin`.

Updating later: pull the new code, `npm ci`, `npx prisma migrate deploy` (only if migrations changed), `npm run build`, Restart.

## Before announcing the shop

- [ ] Admin → Settings → Delivery: save the real delivery charges (the `/delivery` page shows none until you do; checkout otherwise uses fallback values).
- [ ] Admin → Settings → Contact: confirm phone, email, address (defaults are the owner-provided Facebook-page details).
- [ ] Remove or keep the 10 demo products (labelled "ডেমো") and add real products with real photos.
- [ ] Review Terms, Privacy and Returns wording.
- [ ] Create the `noreply@` / `info@` mailboxes or point SMTP at an existing one.

## Backups

The Bitoron backup subsystem (PostgreSQL `pg_dump`) was removed. Use cPanel *Backup* and/or a scheduled `mysqldump` job until a MySQL-native routine is added.
