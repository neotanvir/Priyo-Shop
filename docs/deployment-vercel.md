# Deploying Priyo Shop on Vercel

Status: prepared on branch `chore/vercel-ready`; **not deployed**. DNS for
`priyo-shop.xyz` still points at the cPanel host and stays there until the owner
decides to switch.

## Plan, in order

1. **Test copy on a Vercel preview URL** (`*.vercel.app`) against a *test* database.
   The live cPanel site and its database are not touched.
2. Prove it there: storefront, a cash-on-delivery order, admin login, password-reset
   email, Cloudinary upload.
3. **Before real orders:** Vercel **Pro** (Hobby is personal and non-commercial; a shop
   is commercial) and a managed database instead of a cPanel MySQL opened to `%`.
4. Only then change DNS. Keep the MX and mail records exactly as they are — email for
   `@priyo-shop.xyz` lives on the cPanel host.

## Settings

| Setting | Value | Why |
| --- | --- | --- |
| Framework | Next.js (auto) | |
| Build command | default (`npm run build`) | it now runs `prisma generate` first |
| Function region | `bom1` (Mumbai), set in `vercel.json` | nearest to Bangladesh |
| Node | default | |

### Why `build` runs `prisma generate`

Vercel's npm does not run install scripts, so `postinstall: prisma generate` never
fires — with or without a build cache. Without a generated client the build fails
collecting page data. The `build` script generates it itself.

## Environment variables

Mark every secret **Sensitive** in Vercel. A sensitive value cannot be read back, by
anyone, after saving; to change it, overwrite it.

Copy the values from the cPanel Node app's environment (cPanel → Setup Node.js App),
not from this repository. Never commit them. `npm run check:env` lists what is expected.

`DATABASE_URL` for a serverless host needs a small connection pool, because every
function instance opens its own connections and a shared MySQL allows few per user:

```
mysql://USER:PASSWORD@HOST:3306/DATABASE?connection_limit=1
```

## Backups

The one-click backup in Admin → Settings → Backups needs a dump binary and a
persistent disk. Vercel has neither, so there it returns a plain explanation instead
of failing obscurely. Take backups on the database host (the cron script in
`scripts/ops/backup-db.mjs` and `docs/backup-and-rollback.md`).

## What not to do

- Do not point the Vercel copy at the live database until the checks above pass.
- Do not set `sslaccept=accept_invalid_certs` to make a connection work. If the
  database host's certificate cannot be verified, that is a decision for the owner.
- Do not change DNS without the owner's explicit approval.
