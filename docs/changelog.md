# Changelog

All notable changes to Priyo Shop. Format: [Keep a Changelog](https://keepachangelog.com/), SemVer.

## [Unreleased]

### Added
- Admin-managed homepage slider: Admin → Settings → Homepage Slider lets an admin add up to 8 slides, upload or pick an image for each (Cloudinary), set an optional link and alt text, and reorder or remove them. The homepage shows the slides; with none configured the standard banner stays. Server-rendered, first image eager, small client script only for autoplay/controls (pauses on hover/focus, off for reduced motion). Stored in `SystemSetting` key `homepage_hero_slides` (no migration).
- Regression guard that fails if English UI text returns in the translated customer-facing files (`src/lib/i18n/bengaliUiGuard.test.ts`).

### Changed
- Categories added in the admin dashboard now appear on the storefront. The homepage "ক্যাটাগরি অনুযায়ী কিনুন" section, the categories page, the category filter, product breadcrumbs and the sitemap read the database instead of a fixed list of two; every new category gets its own page (`/categories/<slug>`). The two original shawl categories keep their curated Bengali copy and artwork; other categories use the name, description and image entered in the admin (a default image when none). The header menu and footer links still list the two original categories.
- `server.js` caps Prisma's query-engine worker threads (`TOKIO_WORKER_THREADS`, default 2) before Next.js loads. On the shared host every thread counts toward the 120-process limit, and Prisma opened 48 worker threads per instance (~60 threads each; two instances measured at 119/120 by Hostever). A value already set in the process environment still wins. Guarded by `src/lib/serverThreadCap.test.ts`. The connection pool is unchanged.
- Server start no longer runs `git` to find the build commit (one fewer short-lived process per start). The commit is captured at build time (`PRIYO_BUILD_COMMIT`, CI `GITHUB_SHA`, or `git` during `next build`/`next dev`) and baked into the build; `/api/version` and `X-Priyo-Commit` are unchanged. A regression test (`src/lib/buildInfo.test.ts`) verifies no child process is spawned at server start.
- Login, register, forgot/reset password, verify email, auth validation/server messages and the customer account menu are now in Bengali; Better Auth server messages are localized and raw technical errors are no longer shown.
- Checkout, order confirmation, validation and server messages (stock, coupon, payment, review submit) are now in Bengali; known English domain errors are localized by `localizeCheckoutMessage`, unknown ones pass through unchanged.
- Share block labels ("Link copied", "Share / Copy link") on the product page are now in Bengali.
- Cart and product page UI is now in Bengali (polite "আপনি" tone): cart, cart drawer, empty state, quantity stepper, buy box, tabs, reviews, share, gallery labels, product cards, specification labels.

### Removed
- Non-functional Google/Facebook sign-in buttons (no OAuth was configured) from the login and register forms.

### Fixed
- Cart page no longer flashes "your cart is empty" before the saved cart loads (skeleton until hydration).
- "Resend verification email" no longer claims success without sending: it now reports the real outcome (not signed in, no email on the account, already verified, email not configured, or a send request made).
- Order stock movements (placement, cancel/return restock, reopen re-deduct) are now recorded in the stock audit log (`InventoryLog`).
- On phones the product page purchase bar no longer sits behind the bottom navigation, and its Buy button label is no longer truncated.
- Admin order detail now shows the order line's real SKU and variant name instead of the internal product id.
- Cart and checkout thumbnails now show the image of the selected variant, not always the first product image.
- Order confirmation page showed Delivery ৳0 and the wrong total for guest orders; it now shows the delivery fee the customer was charged (regression test added).

### Added
- Priyo Shop storefront: Bengali hero ("শীতের সঙ্গী, সাশ্রয়ী শাল"), category cards,
  *Under BDT 500* grid, *New Arrivals* (hidden when empty) / featured fallback, benefits strip, footer.
- Server-rendered listings with category / price / colour / in-stock filters, sorting and pagination:
  `/products`, `/categories/[slug]`, `/collections/under-500`, `/collections/new-arrivals`, `/search`.
- Mobile bottom navigation (Home, Categories, Search, Cart, Account).
- Delivery and Returns pages; rewritten About, Contact, Terms, Privacy.
- MySQL baseline migration, seed with two categories and a clearly labelled demo catalogue (`Product.isDemo`).

### Changed
- Database: PostgreSQL → MySQL (Prisma + Better Auth).
- Standard retail pricing only; orders no longer involve deposits, wallets or profit sharing.
- Branding, colours and icons; storage keys and media folder prefix renamed.

### Removed
- All reseller functionality, the Backup & Recovery Center, Bitoron demo catalogue/images, homepage CMS.
