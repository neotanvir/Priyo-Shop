# Database (MySQL)

Prisma 6, `provider = "mysql"`, a single `DATABASE_URL`. Target: MySQL 8.0+ or
MariaDB 10.6+ (utf8mb4). Better Auth uses the Prisma adapter with `provider: "mysql"`.

## Migrations

`prisma/migrations/20261020000000_init/migration.sql` is a single fresh MySQL
baseline generated from `schema.prisma` (`prisma migrate diff --from-empty
--to-schema-datamodel`). The old PostgreSQL migration history was intentionally
discarded — it cannot run on MySQL. Apply with:

```bash
npx prisma migrate deploy      # against an EMPTY database
npm run db:seed
```

Never run migrations against any database that belongs to another project.

## Models (38)

Identity: `User`, `Session`, `Account`, `Verification`, `VerificationToken`,
`RateLimit`, `Role`, `Permission`, `UserRole`, `RolePermission`.
Catalogue: `Brand`, `Category`, `Product` (`isDemo`), `ProductVariant`,
`ProductImage`, `Inventory`, `InventoryLog`, `MediaAsset`, `MediaFolder`,
`HomepageProductPlacement`.
Commerce: `Address`, `Cart`, `CartItem`, `Order`, `OrderItem`, `OrderTimeline`,
`OrderNote`, `OrderSequence`, `CourierTracking`, `Payment`, `Coupon`.
Engagement/ops: `Review`, `Wishlist`, `Notification`, `AuditLog`, `SystemSetting`,
`EmailLog`, `EmailTemplate`.

Removed vs. Bitoron: `Reseller`, `Wallet`, `WalletTransaction`, `DepositRequest`,
`WithdrawalRequest`, `Withdrawal`, `CommissionRecord`, `SettlementRecord`, and the
backup models (`BackupRecord`, `BackupJobLock`, `RestoreRequest`).

## PostgreSQL → MySQL changes in code

| Area | Change |
| --- | --- |
| Text search | `mode: "insensitive"` removed (utf8mb4 `_unicode_ci` collation is case-insensitive) |
| JSON filters | `Notification.data` path filter uses JSONPath string `"$.timelineEntryId"` |
| Raw SQL | Inventory decrement uses backtick identifiers (`UPDATE \`Inventory\` …`) |
| Unique-violation detection | P2002 `meta.target` is an index-name string on MySQL (checkout idempotency check handles both) |
| Column types | Long text fields are `@db.Text`; addresses/names are `VarChar(255)` |
| Enums | Native MySQL `ENUM` columns |

## Verified vs. not yet verified

Verified: schema validates (`prisma validate`), client generates, baseline SQL
generates, application type-checks and builds, unit/regression suites pass.

**Not yet verified against a live MySQL server**: applying the migration, the
seed, JSON-path colour filter, the raw inventory `UPDATE`, checkout transactions.
Run the checklist in `docs/deployment-cpanel.md` against a throw-away database
before launch.
