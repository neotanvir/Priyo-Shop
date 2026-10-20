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
- [ ] 4. Browser test of checkout (local DB only): add to cart, cash-on-delivery order, success page, stock deduction, order visible in admin
- [ ] 5. Production admin login and password change (credentials were generated server-side; not yet used)

## P1: before launch

- [ ] 6. Remaining English UI in checkout, cart, login and some admin text translated to Bengali (customer-facing first)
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
