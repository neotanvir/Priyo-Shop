# Priyo Shop Deployment Status

- **Last updated:** 2026-10-23 09:30 UTC
- **Repository:** neotanvir/Priyo-Shop
- **Branch:** main
- **Latest pushed commit:** `505462a9a9b984bd46bda94650f8722d82fbdebe` (`origin/main`; GitHub Actions run #11 succeeded on it). **Production runs this same commit** (`/api/version` reports `505462a`).
- **Status file commit:** the commit that last touched this file (`git log -1 -- DEPLOYMENT_STATUS.md`); a file cannot contain its own commit SHA
- **Overall status:** Production site is up and healthy (storefront, admin, password-reset email and Cloudinary uploads working). The 2026-10-19 Hostever incident was caused by Prisma opening 48 worker threads per app instance against a thread-counting limit; fixed by a thread cap (see the 2026-10-23 milestone). Open: production checkout test, HTTPS redirect, real catalogue data, backups.
- **Production app restarted:** Yes, by touching `tmp/restart.txt` after each deploy (latest 2026-10-23 about 09:07 UTC); one `lsnode` instance remained afterwards

> Evidence rule: everything under "Verified" was run by Claude Code during the milestone it names. Items copied from earlier hand-over notes are labelled **reported** and are not current facts.

## Latest Milestone

**2026-10-23: incident resolved, several deploys, new features live.**

- **Root cause of 120/120 (confirmed by the Hostever process breakdown):** two `lsnode` instances of this app, about 60 threads each (48 Prisma `tokio-runtime-w` threads from one worker per visible CPU core, 5 node, 4 libuv, 3 other) = 119 of 120. CloudLinux counts every thread as a task, and the limit is shared with the account's other sites.
- **Fix (`server.js`, commit `b96de9d`):** `TOKIO_WORKER_THREADS` defaults to 2 before Next.js and Prisma load. Measured on the host after deploy: one instance is about 16 threads and the account total 19 to 39 of 120. A build peaks around 84 of 120 and CPU 148 of 150, then drops.
- **Also fixed and deployed:** no runtime `git` at server start (`85e471e`), bounded SMTP timeouts and non-blocking admin-created-user email (`f8d5f70`), reset-password page opens for signed-in users (`8423d4e`), dashboard order images unoptimized (`cd62aa6`), admin product form failures visible (`6779618`).
- **New features live:** admin-managed homepage slider (`e2f352e`, Admin > Settings > Homepage Slider) and storefront categories read from the database (`505462a`: homepage cards, categories page, filter, sitemap, header menu and footer).
- **Verified on production (owner-reported unless marked):** admin login and password change; SMTP (mailbox `admin@priyo-shop.xyz`, host = server hostname, port 465) with a password-reset email received; a Cloudinary upload (image URL under `res.cloudinary.com`). Verified by Claude Code over SSH and curl: `/api/version` commit, one `lsnode` instance, thread and process counts, HTTP 200 for `/`, `/products`, `/categories`, `/login`, `/about` and `/sitemap.xml`.
- **Deploy method used (no GitHub token on the server):** `git archive HEAD` of the commit that passed CI, `scp`, extract over the app folder, limited-thread build (`NEXT_BUILD_CPUS=1 RAYON_NUM_THREADS=2 TOKIO_WORKER_THREADS=2`), then `touch tmp/restart.txt`. Details in docs/deployment-cpanel.md. SSH is used one-shot and only with the process count checked every time.
- **Observed:** a restart sometimes left a second `lsnode` instance for a short time and sometimes did not. With the thread cap this is harmless (about 16 threads each).
- **Still open:** production cash-on-delivery checkout test (the owner places and cancels a test order); HTTP to HTTPS redirect (plain HTTP now answers 200 instead of 500 but does not redirect; enable Force HTTPS Redirect for the domain in cPanel > Domains); real products, photos and delivery charges; database backups (docs/backup-and-rollback.md); the GitHub Actions notice about Node 20 actions.

Previous milestone (2026-10-20):

**2026-10-20 — Local stabilisation pass.** Local code verified (`tsc`, lint, 311 regression checks, local production build and start, COD checkout, stock ledger, auth, mobile layout); D7 and D9 fixed locally (uncommitted). **Production is unchanged and the Hostever incident is unresolved; deployment is blocked and not authorised.**

Previous milestone:

**2026-10-19 21:16 UTC — Production restart and first live checks.** The Passenger app was restarted once and `https://priyo-shop.xyz` serves the Priyo Shop storefront from the production database.

**Release checklist:** see [docs/release-checklist.md](docs/release-checklist.md) (prioritized features, tests, bugs, configuration, blockers). Local-first workflow: develop and test locally; deploy only after P0 items pass, the Hostever incident is resolved, a backup/rollback plan exists, and the owner approves.

**Local checkout test (2026-10-20, local database only):** a real-browser cash-on-delivery order was placed, persisted correctly (order total ৳710), deducted stock correctly (navy variant 18 → 16) and appeared correctly in the local admin. One launch-blocking defect was found (the confirmation page showed the wrong delivery fee and total, ৳0 / ৳640 instead of ৳70 / ৳710); it has since been fixed locally with a regression test and re-verified with a second local order (page showed ৳70 / ৳390, matching the database). Further minor defects are listed in `docs/release-checklist.md`. No code was changed, nothing was deployed, production was not touched.

## Incident: production failing and hosting resource limit (open, unresolved)

**Verified by Claude Code (HTTP checks from outside, 2026-10-20 ~07:58 UTC):**
- `https://priyo-shop.xyz/` returns **500**. `/api/version` returns 200.
- On 2026-10-19 ~21:25 UTC, `/`, `/products`, `/collections/under-500`, `/contact`, `/delivery`, `/login`, `/sitemap.xml` and `/api/auth/get-session` all returned 500, while `/api/version`, `/robots.txt` and the `/admin` redirect worked. These pages had returned 200 at ~21:17–21:19 UTC, so the site regressed after the restart check.
- The error page shows Next.js digest `1351488887`, emitted by the root layout (it appears on every page, including pages with no product queries). The running build is the one built on 2026-10-19.
- SSH has been reset by the server ("Connection reset by peer") on every attempt since ~21:18 UTC, including attempts on 2026-10-19 ~21:25 UTC and later. No server logs have been read.

**Reported by the owner (not independently verified):**
- cPanel → Resource Usage and Setup Node.js App show `cagefs_enter: Unable to fork`.
- cPanel reports Number of Processes at **120/120 (100%)**.
- The owner has prepared a ticket for Hostever support.

**Hypothesis (not proven):** the process limit blocks new processes/threads, which would explain the SSH resets, the earlier build/seed thread errors and failing database-backed pages. The underlying exception for digest `1351488887` has not been seen. Part of the load may come from leftover Priyo Shop test or build processes started during this deployment; this is unconfirmed and cannot be checked until process-level access returns.

**Support response (recorded, not a fix):** the owner received a Hostever reply suggesting inspecting processes from a terminal. That is a suggestion, not evidence the underlying limit problem is resolved; SSH to the host has been reset on every attempt, and no process was killed by Claude Code. Hostever had earlier killed the account's processes (owner-forwarded message); the site still failed afterwards with the same database-layer errors.

**Evidence from the owner-pasted `stderr.log`:** `P1001 Can't reach database server at localhost:3306` (digest `1351488887`) and Prisma engine panics `PANIC: timer has gone away` (digests `883598327`, `3463367020`), plus earlier start-up errors from before `.env`/the build existed. Consistent with thread/process exhaustion, not proven.

**Not done / pending:** no process inspection, no log reading by Claude Code, no cleanup, no restart. No production change has been made since the single 2026-10-19 21:16 UTC restart.

## Local development (started 2026-10-20)

Read-only local audit completed 2026-10-20 (nothing modified):
- Path `D:\Projects\priyo-shop`, branch `main`, HEAD equals `origin/main`, working tree clean, no stashes. Local code equals the latest application commit plus the status-file commits.
- Node v24.18.0 (production uses 22.23.3), npm 11.16.0, Git 2.55. `node_modules` installed and Prisma client generated.
- **No local MySQL/MariaDB** installed, nothing listening on port 3306, no Docker. **No local `.env`** (only `.env.example`).
- The audit blocker (no local MySQL/MariaDB, no `.env`) has since been resolved — see "Local setup result" below.

### Local setup result (verified by Claude Code, 2026-10-20)
- MariaDB 11.4.13 installed locally by the owner (same series as production); service running.
- Empty database `priyo_local` and a dedicated local user created by the owner running a prepared SQL file; `.env` generated locally (gitignored; values never printed or committed).
- `prisma migrate deploy`: applied `20261020000000_init` successfully. `npm run db:seed`: completed.
- `npm run dev` ran at http://localhost:3000 (stopped on 2026-10-20 for the production build test). Checked at setup: key routes 200, `/products` lists 10 demo products, `/admin` redirects to login. Checkout, admin sign-in and the regression suite were tested afterwards — see the checklist and Milestone History.
- Local-only; production, its database and Bitoron were not touched. MariaDB currently listens on all interfaces locally (owner may restrict with `bind-address=127.0.0.1`).
- Local test data now exists and is preserved: 5 test COD orders, the `TEST Customer` account, stock changes (grey 23, navy 14). Production data is not involved.

## CI Phase 1: CI build and artifact validation (GitHub Actions, 2026-10-20)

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

## Verified Results

### Local (Windows, dummy database URL) — commit `dcb805a`
| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | pass, no errors |
| `npm run lint` | pass, 0 errors, 0 warnings |
| `npm run test:regression` | pass — 286 PASS, 0 failures |
| `npm run build` (Turbopack) and `npx next build` (webpack) | both compile; 6/6 static pages |

### Disposable database rehearsal (separate test DB, run on the production host, MariaDB 11.4)
| Check | Result |
| --- | --- |
| `prisma migrate deploy` | pass — 38 application tables + migrations table |
| Seed run twice | pass, stable counts: 2 categories, 10 demo products, 20 variants, 20 stock rows, 4 roles, 1 admin |
| HTTP smoke test | 43/43 pass (home, filters incl. colour JSON filter, sorting, search, collections, 404s, contact, sitemap, robots, manifest, OG image) |
| Order pipeline script | stock deducted/restored, oversell rejected, duplicate idempotency key recognised, 200-char address stored — pass. One assertion failed only because the test expected a dash in the order number; the real format is `YYMMDD` + 5 digits (e.g. `26102000001`), no dash |
| Sign-up / sign-in / admin pages script | pass (customer sign-up, sign-in, wrong-password rejected, seeded admin sign-in, 5 admin pages) |

### Server build (production host, commit `dcb805a`)
| Check | Result |
| --- | --- |
| Source files vs commit | 506/506 files identical (checksum compare) |
| First production build (Turbopack) | **failed** — CloudLinux thread/process limit (`Resource temporarily unavailable`) |
| Second production build (webpack, 1 CPU, 1 Rayon/Tokio thread) | pass, 42 s compile, 6/6 pages, `.next/BUILD_ID` present (`QKysBACC-NYH4WAa-nAKX`) |

### Production (live domain), checked 2026-10-19 ~21:17–21:19 UTC
| Check | Result |
| --- | --- |
| DNS `priyo-shop.xyz` | resolves to the hosting server |
| TLS | valid Let's Encrypt certificate (verify result 0), expires 2027-01-14; wildcard SAN covers the domain; HTTP/1.1 |
| `https://priyo-shop.xyz/` and `https://www.priyo-shop.xyz/` | 200 |
| `/`, `/products`, `/collections/under-500`, `/contact`, `/delivery`, `/sitemap.xml`, `/robots.txt`, `/api/version` | 200 |
| `/admin` (not signed in) | 307 redirect to `/login?redirect=%2Fadmin` |
| Compression | `content-encoding: br` on HTML/XML/JSON responses (applied by the web-server layer, not Node) |
| `/products` renders products from the production database | 10 distinct demo products found |
| `/api/auth/get-session` | 200 (auth initialised) |
| `https://` response stability | 3/3 requests 200 |

## Current Server State

- Application files uploaded to the Node.js app root; identical to commit `dcb805a` (506 files).
- Dependencies installed with `npm ci --include=dev` (the host's npm omits dev dependencies by default).
- Production build present (`.next/BUILD_ID` exists, server output and manifests present).
- A production `.env` exists with owner-only permissions (mode 600) and was confirmed to contain the four required variable names (database URL, auth secret, auth URL, public site URL) plus a build-concurrency setting. **Values are never recorded here.**
- cPanel → Setup Node.js App → Environment variables list is **empty** (reported by the owner). The app does not need them: Next.js loads `.env` from the app root at process start, and after the restart the live site reads the production database and initialises authentication, which proves `.env` is being loaded. Caveat: `.env` is read only when the process starts — a process started before `.env` existed (this happened once earlier, before the restart) fails with "DATABASE_URL not configured" until restarted.
- Passenger started the real `server.js` after the 21:16 UTC restart. The original cPanel placeholder is preserved in the app's `tmp/` folder as a backup.
- SMTP and Cloudinary are **not configured** (email and admin image upload unavailable; demo images are local files).

## Database Safety

- **Production database (`bytemart_priyoshop`):** a dedicated user was created for it; the database was verified empty and identity-checked, set to utf8mb4, migrated (`20261020000000_init`, 38 tables) and seeded (2 categories, 10 demo products, 20 variants, 4 roles, 1 admin). Seed first panicked on a host thread limit with nothing inserted, then succeeded on one approved retry with a single DB connection. Row counts after seeding were verified: Category 2, Product 10 (all demo), Variant 20, Inventory 20, Role 4, Permission 8, EmailTemplate 6, User 1, Order 0.
- No production-database changes were made during the restart/verification milestone (HTTP GET requests only; no sign-in, no orders).
- **Disposable test database (`bytemart_priyotest`)** was used for the rehearsal and is still present; it contains test accounts and an order from the rehearsal and can be deleted when no longer needed.
- Schema backups (and one with seeded rows) are stored outside the web root with owner-only permissions.
- The original Bitoron repository, site and databases were not touched.

## Known Issues and Unverified Items

**Open defect — plain HTTP returns 500.** `http://priyo-shop.xyz/` (and `www`) returns HTTP 500 for page routes instead of redirecting to HTTPS (`/api/version` over HTTP returns 200). HTTPS works. Cause not yet diagnosed. A redirect to HTTPS at the hosting layer is the intended fix (see Next Recommended Action).

**Access issue.** SSH connections to the server started to be reset by the peer at about 21:18 UTC, after many sessions; cause unknown (likely a login/connection throttle). Application error logs have therefore not been re-read since the restart.

**Not verified (production):**
- Customer checkout and a cash-on-delivery order on the live site (verified only locally and by script on the disposable database)
- Admin sign-in on production (the generated admin password has not been used or retrieved by Claude Code)
- Email sending (SMTP not configured)
- Behaviour under sustained use, Passenger auto-restart, and the application error log after the restart
- Security headers, caching headers and Core Web Vitals on the live site
- Real delivery charges (checkout falls back to built-in default charges until the owner saves real ones in Admin → Settings → Delivery)
- Owner confirmation of the address, phone and email shown in the footer/contact page (taken from the owner's Facebook page screenshot)
- Terms, privacy and returns wording (generic Bengali text, needs owner/legal review)

**Corrections to earlier hand-over notes:** commits `2e3a5a5` and `dcb805a` *are* pushed to GitHub (`main` = `dcb805a`); the server *does* now have a production `.env`, a production build and a restart.

## Blockers and Required Approval

0. **Hosting:** Hostever must clear or explain the 120/120 process usage and the `cagefs_enter: Unable to fork` errors. Until then SSH is unusable and the site returns 500. Awaiting the ticket outcome.

1. Owner action in cPanel: enable **Force HTTPS Redirect** for `priyo-shop.xyz` (or approve me to add an HTTPS redirect rule) so plain-HTTP visitors are not shown a 500.
2. Owner decision when SSH access is restored: approve a read-only look at the application error log to diagnose the HTTP 500.
3. Owner action: retrieve the generated admin credential file from the server over a secure channel (SFTP / File Manager), sign in, and change the password.
4. Owner decision: whether to keep the 10 labelled demo products on the live site.

## Next Recommended Action

1. Owner: review this status and the checklist; decide what to commit/push (D7/D9 and docs are uncommitted).
2. Hostever: ask them to state the account's process/thread limits and what holds the 120 processes; do not treat the terminal-inspection suggestion as a fix. When SSH works, do a read-only process and log check first (no kill, no restart without approval).
3. Before any deploy: backup and rollback plan, the `.env` limits fix, real business data, SMTP decision — then a fresh approval.
4. Later: Force HTTPS Redirect in cPanel and re-test plain HTTP.

## Milestone History

- **2026-10-20 11:52 UTC** — CI Phase 1 verified: GitHub Actions run #2 on `a762bfe` succeeded (https://github.com/neotanvir/Priyo-Shop/actions/runs/39416933558); standalone artifact 2,930 files / ~193 MB, archive 65,153,196 bytes, validated on Node 22 with OpenSSL 1.1 and OpenSSL 3 (figures owner-supplied from the log). `argon2` does not load on glibc < 2.34; the app falls back to `bcryptjs`; read-only audit shows live authentication does not depend on it. Hostever compatibility not proven. Nothing deployed or uploaded to the host; production unchanged. Documentation changes proposed, awaiting owner approval to commit.
- **2026-10-20 10:34 UTC** — Stabilisation and verification pass (local only, `priyo_local`). Git: `main` = `origin/main` = `c42b845`, clean at start, only `origin` has an enabled push URL (`bitoron-upstream` push is disabled), 0 stashes — every earlier change was already pushed. Checks: `tsc` exit 0, lint clean, regression 311 PASS / 0 failures, Bengali guard proven to catch a reintroduced English label. Fixed locally and left **uncommitted**: D7 (cart skeleton until hydration) and D9 (honest resend-verification action). Local production build (exit 0, 1m19s) and `next start` verified: 24 public routes 200, COD order `26102000005` (৳390, stock 24→23, stock-ledger row), admin sign-in, cart, mobile bar at 375/320px. Dev and production servers stopped afterwards. Existing local test orders, `TEST Customer` and stock preserved. Nothing pushed or deployed; production untouched; Hostever incident unresolved.
- **2026-10-20 10:07 UTC** — D8 (mobile purchase bar hidden behind bottom nav) and D4 (no stock log for order stock changes) fixed locally and verified on `priyo_local` / in the browser; D4 has regression tests. `tsc`, lint and all regression suites pass. Not committed, not deployed; production untouched. Local test order `26102000004` was cancelled and reopened during verification and is now an active test order.
- **2026-10-20 09:58 UTC** — Bengali translation Stage 4: regression guard (`bengaliUiGuard.test.ts`) added; it passes on the current tree and was shown to fail when an English label is reintroduced; one leftover English string in `ShareActions.tsx` fixed. `tsc`, lint and all regression suites pass. Not committed, not deployed; production untouched.
- **2026-10-20 09:25 UTC** — Bengali translation Stage 3 (login, register, forgot/reset password, verify email, auth messages, customer account menu; inactive Google/Facebook placeholder buttons removed) implemented locally and verified in the browser on `priyo_local` (including a local test sign-up and admin sign-in); `tsc`, lint and all regression suites pass. Not committed, not deployed; production untouched.
- **2026-10-20 09:16 UTC** — Bengali translation Stage 2 (checkout, validation and server messages, order confirmation, review-submit messages) implemented locally and verified in the browser on `priyo_local` (new local COD order, validation, coupon and stock-warning messages); `tsc`, lint and all regression suites pass. Not committed, not deployed; production untouched.
- **2026-10-20 09:05 UTC** — Bengali translation Stage 1 (cart + product page) implemented locally and verified in the browser (desktop and 375px mobile); `tsc`, lint and all regression suites pass. Text-only changes; not committed, not deployed; production untouched. New defect D8 (mobile purchase bar hidden behind bottom nav) logged.
- **2026-10-20 08:56 UTC** — D2 (admin order line SKU/variant name) and D3 (cart image for chosen variant) fixed locally with regression tests and verified in the browser on `priyo_local`; `tsc`, lint and all regression suites pass. Not deployed; production untouched.
- **2026-10-20 08:51 UTC** — D1 (confirmation page delivery fee/total) fixed locally with regression test and verified in the browser on `priyo_local`; `tsc`, lint and all regression suites pass. Not deployed; production untouched.
- **2026-10-20 08:47 UTC** — Local browser checkout/COD test completed on `priyo_local`: order, stock and admin visibility verified; defects D1–D6 recorded (D1 blocks launch). No code change, no production change.
- **2026-10-20 08:41 UTC** — Release checklist added (`docs/release-checklist.md`); local-first workflow adopted. Docs only; no production change.
- **2026-10-20 08:24 UTC** — Local development environment set up and verified (MariaDB 11.4.13, migrate, seed, dev server, key pages 200). No production change; incident still open.
- **2026-10-20 08:00 UTC** — Incident recorded (500s, process limit 120/120, `cagefs_enter` errors, support ticket prepared). Read-only local audit completed. Nothing resolved; no production change.
- **2026-10-19 21:20 UTC** — Status file created. Code state `dcb805a`. Live HTTPS checks pass; plain-HTTP 500 and SSH resets recorded as open items. Owner approval needed for the HTTPS redirect.
- **2026-10-19 21:16 UTC** — Passenger restarted once (`tmp/restart.txt`). `https://priyo-shop.xyz` serves the storefront; compression `br`; TLS valid; 10 demo products read from the production database. Needed approval: given.
- **2026-10-19 ≈21:10–21:13 UTC** — Production build succeeded (webpack, low concurrency) after a Turbopack build failed on host thread limits; 43/43 read-only smoke checks passed on a temporary port against the production database. Approval: given.
- **2026-10-19 ≈21:05–21:09 UTC** — Production database seeded (one approved retry after an initial engine panic); counts verified; backups taken. Approval: given.
- **2026-10-19 ≈21:03 UTC** — Production `.env` (mode 600) created; production database migrated (38 tables) and set to utf8mb4. Approval: given.
- **2026-10-19 ≈20:30–20:55 UTC** — Disposable-database rehearsal: migration, seed ×2, 43/43 site checks, order and sign-in scripts passed on the production host. Content fixes found by the rehearsal (old reseller SEO text, share image) committed as `dcb805a` and pushed. Approval: given.
- **2026-10-19 ≈20:20–20:30 UTC** — Code uploaded to the server (commit `5d9c020`, later `dcb805a`), checksum-verified. Dedicated deploy SSH key authorised by the owner. Approval: given.
- **2026-10-19 (earlier)** — Application converted from the Bitoron codebase: MySQL schema and migration, reseller/backup features removed, Bengali-first storefront, filters, pagination, contact details and Facebook link; commits pushed to `main`. Local checks passed (see above).
