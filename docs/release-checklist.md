# Priyo Shop release checklist

Local-first workflow: build and test locally on a local database only. Deploy
to production only after the P0 items below are done and the owner explicitly
approves. Never copy local demo data into production. Never commit secrets.

Status key (evidence required for DONE — nothing is marked done without it):
- **DONE** — verified with evidence recorded below
- **PARTIAL** — some of it is done and verified, the rest is open
- **BLOCKED** — cannot proceed until something outside the code changes (hosting, owner decision)
- **UNVERIFIED** — believed true or planned, but not checked

Last reviewed: 2026-10-23 09:30 UTC, repository and production both at `505462a`. Production is live; the Hostever incident is resolved (thread cap). Remaining launch items are listed below.

## Baseline (verified locally 2026-10-20)

- **DONE** `npx tsc --noEmit` passes (exit 0)
- **DONE** `npm run lint` passes (no output)
- **DONE** `npm run test:regression` passes: 311 PASS lines, 0 failures, all suites
- **DONE** Local production build and start (Next 15.5.20, Node v24.18.0): `npm run build` exit 0 in 1m19s with no warnings; `next start` ready in 1.6 s; 24 public routes return 200 and `/profile`, `/admin` redirect (307); see "Local production build and start"
- **DONE** Bengali UI guard test proven to fail on a reintroduced English label (`ProductActions.tsx` line 52 reported, file restored, no diff)

## Already implemented

- Bengali-first storefront: home, listings (filters, sort, pagination), "Under ৳500" and "New Arrivals" collections, product pages, search, wishlist, cart, checkout with cash on delivery
- Auth pages (login, register, forgot/reset password, verify email) and account profile
- Admin: products, categories, brands, orders, customers, coupons, reviews, couriers, media, reports, notifications, delivery charges, email templates, roles, users, audit log
- SEO, PWA manifest, 42 test files, MySQL schema + migration, seed with 10 labelled demo products

## P0: release blockers

- **DONE** 1. Hostever incident (120/120, `Unable to fork`, SSH resets, Prisma panics, HTTP 500): resolved 2026-10-23. Cause (Hostever breakdown): two instances at about 60 threads each (48 Prisma worker threads each), and CloudLinux counts threads. Fix: `TOKIO_WORKER_THREADS` default 2 in `server.js` (`b96de9d`). Evidence: one instance is about 16 threads, account total 19 to 39 of 120, all pages 200, `stderr.log` panic count unchanged after the fix.
- **PARTIAL** 2. Backup and rollback: written in docs/backup-and-rollback.md (database export, rollback of a deploy). Not yet exercised: no restore has been tested and no scheduled backup exists. Schema backups from 2026-10-20 are in `~/.priyo-prod/backups` on the server.
- **PARTIAL** 3. Real business data: contact details and Facebook page are in the site (taken from the owner's Facebook page screenshot) but **not owner-confirmed**; delivery charges not saved in admin (checkout uses fallback ৳70/100/130); catalogue is 10 labelled demo products with local SVG placeholders; no real products or photos.
- **DONE** 4. Browser test of checkout on the local database: orders `26102000001`–`26102000005` (COD) stored correctly (totals, shipping, stock, admin visibility); re-run on the production build (order `26102000005`). Defects found were fixed — see "Checkout test results".
- **DONE** 5. Production admin login and password change: reported by the owner on 2026-10-23 (signed in, changed the password; credential files removed from the server). Not exercised by Claude Code.

## P1: before launch

- **PARTIAL** 6. Bengali translation of customer-facing UI (Stages 1–4 pushed: `70c3189`, `eb58354`, `1ced488`, `a2f269f`; guard test in the suite). Still English: the `/profile` customer pages, email templates, district/upazila names and division sub-labels in the location dropdown, unmapped thrown service errors (passed through unchanged), and the admin area (English by decision; admin login/settings validation messages are Bengali because they share validators, so that area is mixed). Remaining English text is not exhaustively inventoried outside the guarded files.
- **DONE** 7. Email: SMTP configured on production (mailbox `admin@priyo-shop.xyz`, server hostname, port 465); the owner received password-reset emails. Consider a dedicated `noreply@` mailbox, and check SPF and DKIM in cPanel > Email Deliverability so mail does not land in spam.
- **DONE** 8. Cloudinary uploads: configured on production; the owner uploaded an image (URL under `res.cloudinary.com/.../priyo-shop/media/`). Video hosting is not built (the uploader accepts images only).
- **UNVERIFIED** 9. Delivery fallback charges (৳70/100/130): working as designed at checkout (verified in orders 2–5), but not confirmed by the owner as real charges.
- **PARTIAL** 10. Payments: only cash on delivery works (verified); bKash/Nagad/card options are shown disabled with "শীঘ্রই" (soon). Owner decision still needed: keep the disabled options or remove them until gateways exist.
- **UNVERIFIED** 11. Terms, privacy and returns wording: generic Bengali text, not reviewed by the owner or a lawyer.

- **DONE** 21. Admin-managed homepage slider (`e2f352e`): Admin > Settings > Homepage Slider; server-rendered, first image eager, falls back to the standard banner. Verified locally (desktop and phone width); the owner is to test it on production.
- **DONE** 22. Storefront categories from the database (`505462a`): homepage, categories page, filter, header menu, footer and sitemap show every category added in the dashboard. Verified locally with a temporary third category; the owner is to confirm on production.
- **BLOCKED** 23. HTTP to HTTPS redirect: plain HTTP serves the site (200) without redirecting and there is no HSTS. Owner action: cPanel > Domains > Force HTTPS Redirect for priyo-shop.xyz (or approve an `.htaccess` rule).
- **UNVERIFIED** 24. Production cash-on-delivery checkout: pages respond (`/cart` and `/checkout` 200) but no order has been placed on production. Owner action: place a test order, check it in the admin and by email, then cancel it (stock is restored on cancel).

## P2: quality and hardening

- **UNVERIFIED** 12. End-to-end browser tests: manual browser checks only; the suite has no browser layer (layout and flow regressions are not automatically caught).
- **DONE** 13. Local production build and start (see Baseline and "Local production build and start").
- **UNVERIFIED** 14. Performance (Lighthouse), accessibility audit, keyboard navigation, slow-network behaviour: not run.
- **PARTIAL** 15. Security headers: production-mode responses carry **no** security headers (no HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy or CSP; `X-Powered-By: Next.js` is sent). Rate limiting exists for auth and checkout lookups (tests pass) but its production configuration is unverified; admin role review not done.
- **PARTIAL** 16. Node 22: GitHub Actions builds and validates the artifact on Node 22 (run #2); local development is still v24.18.0 and the real host's Node 22.23.3 has not been tested against the artifact.
- **UNVERIFIED** 18. Artifact compatibility with the Hostever host (glibc, OpenSSL/libssl, `lsnode`, process limits, `argon2` prebuild needing GLIBC_2.34): not tested; depends on Hostever's answers.
- **PARTIAL** 19. Deployment pipeline: Phase 1 (build, test, validate in CI) done; Phase 2 (staging transfer/activation), the health/rollback mechanics and the production path are not started and need owner approval.
- **UNVERIFIED** 20. Authentication fallback tests: no tests cover `bcryptjs`-only operation or cross-hash behaviour (see the Phase 1 audit); proposed, not written.
- **UNVERIFIED** 17. Local MariaDB listens on all interfaces (`0.0.0.0:3306`); `bind-address=127.0.0.1` not applied (owner action).

## Checkout test results (local, 2026-10-20)

Environment: Windows, local dev server (`npm run dev`, Turbopack, Node 24), local MariaDB 11.4.13, database `priyo_local` (verified before the test), built-in browser at 1024x768. No application code was changed. Test data is fake (name "TEST Local Order", fake phone); no personal data recorded here.

| # | Step | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Open storefront | PASS | home and product pages load (200), Bengali UI |
| 2 | Open product, choose variant and quantity | PASS | `demo-winter-01`, variant Navy (stock 18), quantity 2 |
| 3 | Add to cart | PASS | cart state held 1 line, qty 2, navy variant id |
| 4 | Verify cart | PASS | ৳320 × 2 = ৳640 subtotal and total (delivery not yet applied) |
| 5 | Checkout with valid test data | PASS | delivery recalculated: Inside Dhaka City ৳70, total ৳710; city/district selectors worked |
| 6 | Select Cash on Delivery, submit once | PASS | bKash/Card options correctly disabled ("Soon"); one submit |
| 7 | Confirmation page and order number | PASS with defect D1 | order `26102000001` shown; **page showed Delivery ৳0 and Total ৳640** |
| 8 | Order persisted in local DB | PASS | 1 order: subtotal 640, shipping 70, grand total 710, status/financial status PENDING; 1 item (qty 2, unit 320, line 640); payment COD PENDING 710 |
| 9 | Inventory decreases correctly | PASS | `DEMO-WINTER-01-NAV` 18 → 16, grey variant unchanged at 25, `reserved` 0 |
| 10 | Admin sign-in (local test admin) | PASS | sign-in 200; admin pages load |
| 11 | Admin order list and detail | PASS with defect D2 | order, customer, address, items, subtotal ৳640, shipping ৳70, total ৳710, Cash on Delivery, Pending/Pending |
| 12 | Duplicates, wrong totals, console/network/server errors | PASS (see D-list) | exactly 1 order; no console errors (dev-only LCP warnings); no failed requests apart from aborted router prefetches; no server errors in the dev log |

### Defects and observations

- **D1 (FIXED locally 2026-10-20, re-verified in browser):** the order confirmation page shows Delivery ৳0 and Total ৳640, but the order was stored and charged as shipping ৳70 and total ৳710 (admin and DB agree). The customer sees the wrong total. Reproduce: add navy `demo-winter-01` ×2, checkout, district Dhaka, city Dhaka City (North), COD, place order, compare the success page with the checkout summary. Likely cause: the success page uses the generic "Standard Delivery" method (fee 0) instead of `order.shippingTotal`.
  Fix: `createOrder()` now takes the delivery method the customer was charged (`src/lib/checkout/order.ts`, passed from `CheckoutClient.tsx`); regression test `src/lib/checkout/order.test.ts` (fails without the fix). Re-test: guest order `26102000002` (grey ×1, Dhaka City North, COD): confirmation page showed Delivery ৳70, Total ৳390, matching checkout and the DB (shipping 70, grand total 390); grey stock 25 → 24, navy unchanged at 16; 2 orders total, no server errors.
- **D2 (FIXED locally, verified in browser):** admin order items showed the product id as "SKU" and no variant name. Now `toAdminOrderItem` / `orderItemSkuLabel` (`src/lib/admin/orderItemDisplay.ts`) use the SKU stored on the order line and the variant name; the admin modal shows e.g. "নেভি ব্লু · SKU: DEMO-WINTER-01-NAV". Test: `orderItemDisplay.test.ts`.
- **D3 (FIXED locally, verified in browser):** cart/checkout thumbnails showed the grey image for the navy variant. `toCartProduct` now uses the selected variant's image (`SelectedCartVariant.image`, passed by `resolveSelectedVariant`). Test: `src/lib/cart/variantImage.test.ts` (fails without the fix).
- **D4 (FIXED locally, verified):** investigation showed this was a gap, not intended behaviour: admin adjustments and reservations wrote `InventoryLog` rows, but the three order paths that change on-hand stock (placement raw `UPDATE`, restock on cancel/return, re-deduct on reopen) wrote none, so stock history could not explain a drop. They now record each movement in the same transaction through `src/lib/inventory/stockLedger.ts` (`ORDER_PLACED`, `ORDER_RESTOCK`, `ORDER_REOPENED`, with the order id as reference and quantity/reserved after). Verified on the local DB with order `26102000004`: placed (navy stock 15 → 14, log −1), cancelled in admin (→ 15, log +1), reopened (→ 14, log −1). Tests: `stockLedger.test.ts`. Note: nothing in the UI reads `InventoryLog` yet; the rows are an audit trail for a future stock-history view.
- **D5:** English UI remains on the product page ("Buy Now", "Add to Cart", "Stock"), cart, checkout, order confirmation, login, and admin. Also login shows Google/Facebook buttons although no social login is configured (not tested).
- **D6 (minor):** immediately after sign-in the `/login` page showed an empty body before the redirect; admin showed "Loading dashboard…" for several seconds under the dev server.
- **D7 (FIXED locally, uncommitted, verified):** the cart page showed "আপনার কার্টে কোনো পণ্য নেই" for a moment before the client cart loaded (`CartView` ignored the provider's `hydrated` flag). It now renders a skeleton (`aria-busy`) until hydration. Evidence: the server-rendered HTML of `/cart` contains the skeleton and no empty-state text (it contained the empty state before); after hydration a seeded cart shows its item and an empty cart shows the empty state. The brief flash itself cannot be captured by the tooling, so the proof is the server HTML plus the end states.
- **D8 (FIXED locally, verified at 375px and 320px):** the sticky product purchase bar (`MobilePurchaseBar`) was covered by the fixed bottom navigation (`MobileBottomNav`); both were `bottom-0 z-40`. The bar now sits directly above the nav (`bottom-[calc(3.5rem+safe-area)]`, `z-30`), the product page has enough bottom padding, and the Buy button is wider (the bag icon is hidden below 360px) so "এখনই কিনুন" is no longer truncated. Verified: bar bottom meets nav top with no overlap, all three bar buttons receive taps, no horizontal overflow, footer content stays reachable. There is no automated layout test for this (the suite has no browser layer; see item 12).
- Stage 2 verification (local, guest, browser): checkout page, validation errors (empty form, invalid phone, invalid postcode), invalid coupon, over-stock cart warning and order confirmation all render in Bengali; COD order `26102000003` stored as subtotal 320 + shipping 70 = 390 and navy stock 16 → 15; no server errors; no horizontal overflow at 375px. Remaining English after Stage 2: district/upazila names and division sub-labels in the location dropdown (data), `optionalEmailError` and other `lib/auth` validation messages (Stage 3), moderation/admin messages in `reviewActions.ts`, and unmapped thrown service errors (passed through unchanged by `sanitizeCheckoutError`).
- Stage 3 verification (local, browser): login, register, forgot-password, reset-password and verify-email pages and all their validation/server errors render in Bengali (empty-form errors, wrong password, duplicate phone, password mismatch, invalid email, fake reset/verify tokens); a local test customer sign-up, customer account menu and logout work; the local admin sign-in with redirect to `/admin/orders` still works; no horizontal overflow at 375px. Local test customer `TEST Customer` (fake phone) was left in the local database.
- **D9 (FIXED locally, uncommitted; send path UNVERIFIED):** the verify-email page "Resend verification email" button only flipped a UI flag and claimed "Verification email sent." — there was no backend call at all, and the page text also said a link had already been sent. Now `resendVerificationEmailAction` (`src/app/actions/auth/verificationActions.ts`) decides via the pure `decideResendVerification` (`src/lib/auth/resendVerification.ts`) and reports the real outcome: not signed in → ask to log in; phone-only account (sentinel email) → no email on the account; already verified → says so; SMTP not configured (`isSmtpConfigured()`, presence check only) → says email cannot be sent now; otherwise it calls Better Auth `sendVerificationEmail`, throttled to 3/min per user, and says a *request* was made (delivery cannot be confirmed). Verified in the browser on the local DB: signed out → "ইমেইল আবার পাঠাতে হলে আগে লগ ইন করুন।"; local admin (verified email) → "আপনার ইমেইল ইতিমধ্যে যাচাই করা হয়েছে।"; TEST Customer (phone only) → "…কোনো ইমেইল ঠিকানা নেই…". **Not verified:** the actual send (needs SMTP and a real unverified email). Tests: `resendVerification.test.ts` (4 checks).
- Stage 3 notes: the shared `emailError`/`phoneError` validators now return Bengali, so the admin login and admin settings forms show Bengali validation text while the rest of the admin UI stays English; the admin account menu keeps its English "Logout" (new optional `logoutLabel` prop); unknown/technical auth errors are replaced by a Bengali fallback instead of being shown raw.
- Stage 4 guard (local): `bengaliUiGuard.test.ts` scans 63 customer-facing `.tsx` files (cart, checkout, product page, auth, product-card actions, quantity stepper, product route) for banned English phrases, English-only labels/placeholders/aria-labels and English JSX text lines, ignoring comments, brand names, email and numeric format hints; it also asserts the placeholder social buttons stay removed. Proven to fail with file:line when an English label is put back (checked on `ProductActions.tsx`, then restored). It found and fixed one leftover in the share block (`ShareActions.tsx`, "Link copied" / "Share / Copy link"; that non-compact variant is not currently rendered on any page, so it was not checked visually).
- Test-only note: Address line 2 contained a duplicate of the address because of how the test typed the form; it is not an application defect.
- Local test data preserved (not reset): orders `26102000001`–`26102000005` (order 4 was cancelled then reopened during stock-ledger verification and is active; order 5 was placed on the production build), the `TEST Customer` account (fake phone), and the resulting stock levels (grey 23, navy 14).

## Local production build and start (2026-10-20, `priyo_local` only)

| Check | Result |
| --- | --- |
| Dev server stopped | only this project's own `next dev` processes were stopped (verified by command line); port 3000 free afterwards; MariaDB left running |
| `npm run build` | exit 0, 1m19s, Next 15.5.20 (Turbopack), Node v24.18.0, no warnings; BUILD_ID present; middleware 39.3 kB; shared first-load JS 196 kB |
| `next start -H 127.0.0.1 -p 3000` | ready in 1.6 s, no errors in the server log |
| Routes | `/api/version`, `/`, `/products`, `/products/demo-winter-01`, `/collections/*`, `/categories`, `/cart`, `/checkout`, `/search`, `/contact`, `/delivery`, `/returns`, `/terms`, `/privacy`, `/login`, `/register`, `/forgot-password`, `/verify-email`, `/wishlist`, sitemap, robots, manifest, OG image → 200 (≤0.21 s); `/profile`, `/admin` → 307 |
| Cart | seeded cart renders item and totals (৳320 × 1) with no empty-state text |
| COD checkout (guest) | order `26102000005`: checkout summary ৳320 + ৳70 = ৳390, confirmation page the same; DB subtotal 320, shipping 70, grand total 390 (matches); grey stock 24 → 23; `InventoryLog` row `ORDER_PLACED` −1, quantity after 23, referencing the order |
| Admin sign-in | local admin sign-in with redirect to `/admin/orders` works in production mode; order 5 listed ("Showing 1–5 of 5") |
| Mobile purchase bar | 375px and 320px: bar bottom 756/584 vs nav top 757/585 (no overlap), all three bar buttons receive taps, no label truncated, no horizontal overflow |
| Response headers | `X-Priyo-Commit: c42b845`; no `content-encoding` (`compress:false` by design — compression is expected from the web-server layer; not verifiable locally); no security headers (see item 15) |
| Not covered | `server.js`/LiteSpeed `lsnode` startup path (tested with `next start`, not the production wrapper), Node 22, Hostever limits, sustained load |

## Phase 1: CI build and artifact validation (GitHub Actions, 2026-10-20)

Workflow `.github/workflows/build-and-test.yml` (commit `defb0db`, fixed in `a762bfe`). It type-checks, lints, runs the regression suite, builds twice (current configuration, then standalone with the Prisma `debian-openssl-1.1.x` engine target), assembles an artifact and validates it in Node 22 containers. **It deploys nothing, uses no repository secrets, and uploads nothing to the hosting account.**

**Evidence source:** the step statuses below were seen by Claude Code in a screenshot of the run page. The log figures (test count, file count, sizes, SHA-256, `argon2` detail) were read from the private Actions log by the owner and supplied to Claude Code; Claude Code could not open the private run page itself and has not inspected the raw logs.

### Verified (GitHub Actions run #2)
| Item | Result |
| --- | --- |
| Successful commit | `a762bfe500df8511d3e0d8b435cd700718923a28` |
| Run | https://github.com/neotanvir/Priyo-Shop/actions/runs/39416933558 (job `verify-and-package`, 2m 58s) |
| Install, type check, lint, regression tests | succeeded |
| Regression log (owner-supplied) | 311 `PASS` lines and `ALL REGRESSION SUITES EXECUTED WITH 100% SUCCESS` (the step took ~1 s, so the log line is the evidence, not the duration) |
| Production build (current configuration) and standalone build | both succeeded |
| Prisma generation with the OpenSSL 1.1 target | succeeded |
| Artifact (owner-supplied) | 2,930 files, about 193 MB uncompressed |
| Compressed archive (owner-supplied) | 65,153,196 bytes; SHA-256 `764d2115ec52d540e3159cfab46ef85e3dbd52d74b9957ca102483e3a2267cdf` |
| Upload step | skipped (manual runs only); **no artifact was transferred to the hosting account** |
| Validation in `node:22-bullseye-slim` (OpenSSL 1.1) (owner-supplied) | server started and `/api/version` checks passed; Prisma engine loaded and reached the connection stage against the intentionally unreachable database |
| Validation in `node:22-bookworm-slim` (OpenSSL 3) (owner-supplied) | the same checks passed |
| `argon2` (owner-supplied) | **failed to load in the OpenSSL 1.1 container: `GLIBC_2.34` not available**; the application fell back to `bcryptjs`. It loaded in the OpenSSL 3 container. |

First run #1 (commit `defb0db`) failed: the CI Prisma script wrote its temporary schema to the OS temp directory, so Prisma inferred `/` as the project root and tried `npm i prisma@6.19.3 -D`. Fixed in `a762bfe` (schema copy inside the repository, installed CLI run directly from the repo root).

Measured locally for comparison (Windows, isolated copy): standalone output 2,833 files, 165.8 MB versus about 31,400 files and 851 MB for a full `node_modules`.

### Not proven (assumptions and open questions)
- **Hostever compatibility is NOT proven.** The validation images are stand-ins: `bullseye` (glibc 2.31, OpenSSL 1.1.1) was chosen because the host's `stderr.log` showed Prisma loading the `debian-openssl-1.1.x` engine. The host's real OS, glibc and libssl versions are unknown. Since `argon2` already fails on glibc < 2.34 in the bullseye image, it should be assumed unavailable on the host until Hostever states its glibc version.
- Whether the host allows the transfer methods, `.cpanel.yml` hooks, outbound HTTPS, a staging app and database, and how `lsnode` restarts. Nothing in Phase 1 touched the host.
- The standalone server has no `.env` loading and honours the machine `HOSTNAME`; a start wrapper is required on the host (design only, not built).
- GitHub's runner warns that `actions/checkout@v4` and `actions/setup-node@v4` run on Node 20 (a deprecation notice, not a failure); actions are pinned by tag, not by commit SHA.

### Authentication fallback audit (read-only, no code changed)
- Live login, registration, password reset and change-password go through Better Auth, which hashes with `node:crypto` scrypt (`@better-auth/utils/password`; stored in `Account.password`). `betterAuth.ts` sets no custom hasher and `prisma/seed.ts` uses the same hasher. These flows do **not** depend on `argon2` or `bcryptjs`.
- `src/lib/auth/passwords.ts` (argon2id with a `bcryptjs` cost-12 fallback) is used only by `AuthService.registerUser`, which is called only from `auth.test.ts`; the application's runtime use of `AuthService` is `suspendUser`, which hashes nothing. It writes `User.passwordHash`, a column Better Auth does not read at sign-in.
- Measured locally: a `bcryptjs` hash verifies correctly (correct true, wrong false, ~335 ms at cost 12 on a developer PC); an `$argon2id` hash handed to the `bcryptjs` path returns `false` (silent, no error); `passwords.ts` routes non-argon2 hashes to `bcryptjs` even when `argon2` is loaded.
- Conclusion: the fallback is expected to run on any Node host (pure JavaScript), and no live flow changes when `argon2` is unavailable. The latent risk is mixed hashes: an argon2 hash created on one machine cannot be verified on a host without `argon2`. Unverified: that the production `User.passwordHash` column is empty (production data was not inspected).
- Existing coverage: `auth.test.ts` round-trips `passwords.ts` only in an environment where `argon2` loads; nothing tests the fallback path, cross-hash behaviour, or a Better Auth hash round-trip inside the artifact containers. Recommended tests first (no code change yet): fallback-only round trip, argon2-hash-without-module returns false, a guard that live auth code does not import `passwords.ts`, and a DB-free Better Auth hash/verify check added to the artifact validator.

## Known risks

- Production runs under LiteSpeed `lsnode`, not Passenger; restart behaviour must be confirmed with Hostever
- Prisma query engine panics when the host cannot start threads
- SSH to the host is unusable until Hostever fixes it

## Configuration requirements (names only, never values)

Required: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL`.
Optional: `SMTP_*`, `CLOUDINARY_*`, `SMS_PROVIDER`, `SEED_ADMIN_*` (seed only).
Production and local `.env` files are separate; production secrets never live in this repository.

## Bugs / issues log

- Production returned 500 on database-backed pages at the last check (Prisma P1001 and engine panics); not resolved; Hostever's terminal-inspection reply is a support response, not a fix. See `DEPLOYMENT_STATUS.md`.
- `argon2` needs glibc ≥ 2.34 (fails in the Debian bullseye validation image); the host's glibc is unknown.
