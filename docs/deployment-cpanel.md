# cPanel deployment checklist (not yet executed)

Nothing in this repository has been deployed. The cPanel environment has not been
inspected — the items below are what must be confirmed or created by the owner.

## Facts needed from cPanel

- [ ] **Node.js version** offered by *Setup Node.js App* — Next.js 15 needs Node ≥ 18.18; 20 or 22 recommended.
- [ ] **Application runner** — CloudLinux/Passenger "Setup Node.js App" (expected). Confirm a startup file can be set.
- [ ] **MySQL / MariaDB version** — 8.0+ / 10.6+ with utf8mb4.
- [ ] **Remote MySQL** — if building or migrating from outside cPanel, the client IP must be allow-listed.
- [ ] **SSH or Terminal access** — needed for `npm ci`, `prisma migrate deploy`, `db:seed`.
- [ ] **Resource limits** (memory / processes) — `next build` is memory-hungry; if it fails on the server, build elsewhere and upload.
- [ ] **Domain** — `priyo-shop.xyz` pointed at the hosting, AutoSSL issued, application URL mapped to the Node app.
- [ ] **Email** — mailboxes (e.g. `noreply@`) and SMTP credentials for transactional mail.

## Steps (when approved)

1. Create an **empty** database and a dedicated user in *MySQL® Databases*; grant ALL on that database only.
2. Create the Node.js app: application root = repo checkout, application URL = `priyo-shop.xyz`, Node version per above.
3. Set environment variables (see `.env.example`): `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL`, SMTP, optional Cloudinary.
4. `npm ci && npx prisma migrate deploy && npm run build`.
5. Start via Passenger. `next.config.ts` uses `output: "standalone"`; the entry is `.next/standalone/server.js`
   (copy `public/` and `.next/static/` next to it) or a small `server.js` wrapper that runs `next start`.
6. `SEED_ADMIN_EMAIL=… SEED_ADMIN_PASSWORD=… npm run db:seed` to create roles, categories, demo products and the first admin.
7. Smoke test: homepage, `/products`, filters, add to cart, COD checkout, admin login, product edit.

## Backups

The Bitoron backup/restore subsystem was PostgreSQL-specific (`pg_dump`) and was
removed. Use cPanel *Backup* / scheduled `mysqldump` until a MySQL-native routine is added.
