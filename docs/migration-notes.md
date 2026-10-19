# Migration notes: Bitoron → Priyo Shop

Priyo Shop started from `neotanvir/bitoron` `main` (`b8a2a7a`) as an independent clone.
The original repository, production site, database and media are untouched, and the
clone's `bitoron-upstream` remote has its push URL disabled.

## Removed

- **Reseller features**: reseller dashboard/settings/landing/pricing pages, reseller
  registration, referral codes at checkout, reseller price/MSP/base price fields,
  wallets, deposits, withdrawals, commissions, settlement and early-settlement flows,
  deposit-proof review, the admin reseller/wallet/withdrawal pages, `RESELLER` role.
- **Backup & Recovery Center** (PostgreSQL `pg_dump` based) and Hostinger SFTP tooling.
- **Bitoron marketing**: hero carousel, promo banners, stats, testimonials, how-it-works,
  blog placeholder, homepage CMS admin, static demo catalogue and ~400 demo images.
- Bitoron branding, icons, copy, storage keys (`bitoron.*` → `priyo.*`), Cloudinary
  folder prefix (`bitoron/` → `priyo-shop/`).

## Changed

- PostgreSQL → MySQL (see `docs/database.md`).
- Orders are retail orders: no deposit, profit-share or wallet logic; delivered orders
  settle (cash on delivery), cancelled orders close.
- Admin reports are retail reports (sales, daily, business) computed from order snapshots.
- Search is a server-rendered form, replacing the client-side catalogue search.

## Residual items (known, not blocking)

- `src/lib/admin/store/` is a legacy localStorage admin state; its homepage-section slice
  is unused now that the homepage is fixed. It holds no demo data any more.
- `OrderItem.unitProfit/lineProfit` remain as internal margin snapshots (cost-based).
- `DEFAULT_DELIVERY_CONFIG` charges (৳70/100/130) are fallbacks; set real charges in Admin → Settings → Delivery.
- Terms, privacy, returns and delivery wording is deliberately generic and needs owner review.
- Contact phone/address/email are blank until entered in Admin → Settings.
