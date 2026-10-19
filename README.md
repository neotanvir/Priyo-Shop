# Priyo Shop

Fast, mobile-first e-commerce for affordable shawls in Bangladesh —
`https://priyo-shop.xyz`.

Built on Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Prisma 6
and **MySQL**. Derived from the Bitoron codebase with all reseller features
removed; see [docs/migration-notes.md](docs/migration-notes.md).

## Storefront

- Homepage: hero → category cards → **Under BDT 500** grid → New Arrivals
  (or featured products) → benefits → footer
- `/products` (All Shawls), `/categories/[slug]`, `/collections/under-500`,
  `/collections/new-arrivals`, `/search` — server-rendered, filterable by
  category, price, colour and stock; sort by newest / price; paginated
- Cart, guest or account checkout (cash on delivery), orders, account area
- Admin panel at `/admin` (products, variants, inventory, orders, customers,
  coupons, reports, media, settings)

## Getting started

```bash
npm ci
cp .env.example .env        # fill in DATABASE_URL (MySQL), BETTER_AUTH_SECRET, ...
npx prisma migrate deploy   # applies prisma/migrations to the configured DATABASE
npm run db:seed             # roles, 2 categories, demo products (+ admin if SEED_ADMIN_* set)
npm run dev
```

Use a **new, empty** MySQL database for local development — never another
project's database.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` / `npm start` | Production build / server (no DB needed to build) |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |
| `npm run test:regression` | Unit/regression suites (no DB needed) |
| `npm run db:seed` | Seed roles, categories, demo catalogue |
| `node scripts/generate-demo-images.mjs` | Regenerate placeholder SVG artwork |
| `node scripts/generate-pwa-icons.mjs` | Regenerate app icons |

## Docs

- [docs/architecture.md](docs/architecture.md) — code layout and storefront design
- [docs/database.md](docs/database.md) — MySQL schema notes
- [docs/deployment-cpanel.md](docs/deployment-cpanel.md) — cPanel deployment checklist
- [docs/migration-notes.md](docs/migration-notes.md) — what changed from Bitoron
- [docs/changelog.md](docs/changelog.md)
