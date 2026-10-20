# Priyo Shop release checklist

Local-first workflow: build and test locally on a local database only. Deploy
to production only after the P0 items below are done and the owner explicitly
approves. Never copy local demo data into production. Never commit secrets.

Status key: `[x]` done, `[ ]` open. Update this file after each milestone and
mirror the summary in `DEPLOYMENT_STATUS.md`.

Last reviewed: 2026-10-20 (local audit at commit `3a8576e`).

## Baseline (verified locally 2026-10-20)

- [x] `npx tsc --noEmit` passes
- [x] `npm run lint` passes
- [x] `npm run test:regression` passes (all suites)
- [x] Local dev server: 25 public routes return 200; `/profile` and `/admin*` redirect to login
- [ ] `npm run build` and production-mode start (not run; needs the dev server stopped)

## Already implemented

- Bengali-first storefront: home, listings (filters, sort, pagination), "Under ৳500" and "New Arrivals" collections, product pages, search, wishlist, cart, checkout with cash on delivery
- Auth pages (login, register, forgot/reset password, verify email) and account profile
- Admin: products, categories, brands, orders, customers, coupons, reviews, couriers, media, reports, notifications, delivery charges, email templates, roles, users, audit log
- SEO, PWA manifest, 42 test files, MySQL schema + migration, seed with 10 labelled demo products

## P0: release blockers

- [ ] 1. Hostever incident resolved (process limit, SSH resets, Prisma "timer has gone away" panics) and the production `.env` limits (`connection_limit`, thread cap) applied, with one verified restart
- [ ] 2. Backup and rollback plan agreed before deploy: database dump, previous build kept, placeholder app preserved
- [ ] 3. Real business data: delivery charges saved in admin, real catalogue and photos replacing demo products, owner confirms address, phone and email
- [x] 4. Browser test of checkout (local DB only) completed 2026-10-20: order, stock deduction and admin visibility verified. **Defects found, see "Checkout test results" below** (D1 fixed and re-verified, see below)
- [ ] 5. Production admin login and password change (credentials were generated server-side; not yet used)

## P1: before launch

- [ ] 6. Bengali translation of customer-facing UI (plan approved 2026-10-20). **Stages 1-3 pushed (`70c3189`, `eb58354`, `1ced488`). Stage 4 (English-phrase guard test, `src/lib/i18n/bengaliUiGuard.test.ts`) done locally and passing, uncommitted at time of writing.** Not yet translated: the `/profile` customer pages, email templates (SMTP not configured), thrown service errors without a mapping, district/upazila names; the admin area stays English by decision
- [ ] 7. Email: configure SMTP, or hide password-reset / verification / order-mail flows
- [ ] 8. Priyo Shop Cloudinary account for admin image uploads (demo products use local SVGs)
- [ ] 9. Delivery fallback charges (৳70/100/130) confirmed or removed
- [ ] 10. Payments: only cash on delivery is implemented; remove bKash/Nagad/card options from the UI/schema or plan gateway work
- [ ] 11. Terms, privacy and returns wording reviewed by the owner

## P2: quality and hardening

- [ ] 12. End-to-end browser tests (home, filters, cart, checkout)
- [ ] 13. Local `npm run build` and production-mode start
- [ ] 14. Mobile / slow-network performance (Lighthouse), accessibility, keyboard navigation
- [ ] 15. Security headers, production rate-limit config, admin role review
- [ ] 16. Use Node 22.x locally to match production (22.23.3); local is v24
- [ ] 17. Restrict the local MariaDB to localhost (`bind-address=127.0.0.1`)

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
- **D7 (minor, new):** the cart page briefly shows "Your cart is empty" before the client cart hydrates.
- **D8 (FIXED locally, verified at 375px and 320px):** the sticky product purchase bar (`MobilePurchaseBar`) was covered by the fixed bottom navigation (`MobileBottomNav`); both were `bottom-0 z-40`. The bar now sits directly above the nav (`bottom-[calc(3.5rem+safe-area)]`, `z-30`), the product page has enough bottom padding, and the Buy button is wider (the bag icon is hidden below 360px) so "এখনই কিনুন" is no longer truncated. Verified: bar bottom meets nav top with no overlap, all three bar buttons receive taps, no horizontal overflow, footer content stays reachable. There is no automated layout test for this (the suite has no browser layer; see item 12).
- Stage 2 verification (local, guest, browser): checkout page, validation errors (empty form, invalid phone, invalid postcode), invalid coupon, over-stock cart warning and order confirmation all render in Bengali; COD order `26102000003` stored as subtotal 320 + shipping 70 = 390 and navy stock 16 → 15; no server errors; no horizontal overflow at 375px. Remaining English after Stage 2: district/upazila names and division sub-labels in the location dropdown (data), `optionalEmailError` and other `lib/auth` validation messages (Stage 3), moderation/admin messages in `reviewActions.ts`, and unmapped thrown service errors (passed through unchanged by `sanitizeCheckoutError`).
- Stage 3 verification (local, browser): login, register, forgot-password, reset-password and verify-email pages and all their validation/server errors render in Bengali (empty-form errors, wrong password, duplicate phone, password mismatch, invalid email, fake reset/verify tokens); a local test customer sign-up, customer account menu and logout work; the local admin sign-in with redirect to `/admin/orders` still works; no horizontal overflow at 375px. Local test customer `TEST Customer` (fake phone) was left in the local database.
- **D9 (new, found in Stage 3):** the verify-email page "Resend verification email" button only flips a UI flag and shows "Verification email sent." without sending anything; and password-reset / verification emails cannot be sent until SMTP is configured (checklist item 7).
- Stage 3 notes: the shared `emailError`/`phoneError` validators now return Bengali, so the admin login and admin settings forms show Bengali validation text while the rest of the admin UI stays English; the admin account menu keeps its English "Logout" (new optional `logoutLabel` prop); unknown/technical auth errors are replaced by a Bengali fallback instead of being shown raw.
- Stage 4 guard (local): `bengaliUiGuard.test.ts` scans 63 customer-facing `.tsx` files (cart, checkout, product page, auth, product-card actions, quantity stepper, product route) for banned English phrases, English-only labels/placeholders/aria-labels and English JSX text lines, ignoring comments, brand names, email and numeric format hints; it also asserts the placeholder social buttons stay removed. Proven to fail with file:line when an English label is put back (checked on `ProductActions.tsx`, then restored). It found and fixed one leftover in the share block (`ShareActions.tsx`, "Link copied" / "Share / Copy link"; that non-compact variant is not currently rendered on any page, so it was not checked visually).
- Test-only note: Address line 2 contained a duplicate of the address because of how the test typed the form; it is not an application defect.
- Local test order `26102000001` and its stock change were left in the local database (not reset, per instructions).

## Known risks

- Production runs under LiteSpeed `lsnode`, not Passenger; restart behaviour must be confirmed with Hostever
- Prisma query engine panics when the host cannot start threads
- SSH to the host is unusable until Hostever fixes it

## Configuration requirements (names only, never values)

Required: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL`.
Optional: `SMTP_*`, `CLOUDINARY_*`, `SMS_PROVIDER`, `SEED_ADMIN_*` (seed only).
Production and local `.env` files are separate; production secrets never live in this repository.

## Bugs / issues log

- Production returns 500 on database-backed pages (Prisma P1001 and engine panics); under investigation with Hostever. See `DEPLOYMENT_STATUS.md`.
