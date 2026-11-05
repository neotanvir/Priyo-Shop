# Changelog

All notable changes to Priyo Shop. Format: [Keep a Changelog](https://keepachangelog.com/), SemVer.

## [Unreleased]

### Added
- **Vercel-ready build:** `npm run build` now runs `prisma generate` first (Vercel does not run install scripts, so the generated client was never created there), `vercel.json` pins the Mumbai region, and the dashboard backup says plainly that it cannot run on a serverless host instead of failing obscurely. Not deployed; see `docs/deployment-vercel.md`.
- **Category tree (broad menu & specific homepage categories):** broad categories appear in the main navigation menu and footer shop links (ordered by position, followed by "সব শাল" and collections) while specific child categories appear on the homepage middle section ("ক্যাটাগরি অনুযায়ী কিনুন"). Broad category pages (`/categories/<broad-slug>`) query products from the parent and all child categories in a single bounded database query and display subcategory link pills above the listing. On `/categories`, specific categories are grouped under broad headings. In Admin → Categories, parent category selection enforces a two-level maximum, self-parenting prevention, and childless parent requirements, displaying a "Parent" column and indented child names (deleting a parent safely leaves children top-level). Idempotent setup script added at `scripts/ops/setup-category-groups.mjs` (dry-run mode, remote db protection). See `docs/category-tree.md`.
- **Dashboard backups (super admin):** Admin → Settings → Backups creates a gzipped database backup with one click (`mariadb-dump`, streaming, 120 s limit, single-run lock), lists them with date and size, and offers Download (attachment, audit-logged) and Delete. The newest 14 files are kept on the server in `backups/` (git-ignored, never public); a yellow warning appears when the newest backup is older than 7 days. Images are not included — they live in Cloudinary. A daily cron script (`scripts/ops/backup-db.mjs`, cPanel line in `docs/backup-and-rollback.md`) makes the same backup automatically; the docs also gained a restore drill (restoring overwrites all data — no restore button by design).
- **Category image uploads:** Admin → Categories → edit/add now has "Upload image" and "Choose from library" buttons (with a preview and Remove) beside the image URL; uploads go to `priyo-shop/categories` and appear in Admin → Media. A new **"Sync images from the site"** button on Admin → Media registers images already used by products, variants, categories, the homepage slider and the offer poster that were never uploaded through the library (hand-pasted Cloudinary URLs) — idempotent, Cloudinary-only, never deletes.
- **Homepage offer poster:** an optional static poster (for offers) beside the homepage slider on large screens (slider about 2/3, poster 1/3, admin chooses the side; phones/tablets stack them, slider first). Managed in Admin → Settings → Homepage Slider → "Offer poster" (on/off, image, description, optional link, side); stored in `SystemSetting` key `homepage_hero_poster` (no migration). With the poster off the slider keeps the full width.
- **Site language (Bengali / English):** the storefront can be viewed in English. A new visitor sees a one-time language chooser; a language button sits in the header beside the account link and the choice is remembered in the `priyo_lang` cookie (Bengali is the default). Customer-facing text is written in Bengali in the code and looked up in `src/lib/i18n/messages.en.ts` through `tr("...")` (client: `useLocale()`, server: `await getI18n()`); text without an English entry stays Bengali. Product names, category names, descriptions and other admin-entered content are shown as entered. Page titles for search engines and the admin dashboard remain as before. See docs/i18n.md.
- **Announcement bar:** visitors can close it (remembered in a cookie until the message changes), and admins edit it in Admin > Settings > Announcement Bar (Bengali and optional English text, optional link, on/off) for offers and business updates.
- **Homepage slider placeholders:** until an admin saves the slider, three generated placeholder slides (public/storefront/slides) are shown; saving replaces them, and saving an empty list restores the standard banner.
- **Product variants:** in the admin product form each option row now has "From gallery" to reuse an already uploaded product image for that option, so choosing the option on the product page shows its image.
- `scripts/ops/backup-local-db.mjs` and `scripts/ops/import-live-content.mjs`: back up the local database and copy the live content tables (products, categories, images, settings) into it. See `docs/backup-and-rollback.md`.
- `docs/backup-and-rollback.md`: what to back up, how to export the database, how to roll back a deploy (not yet exercised), and the current deploy procedure in `docs/deployment-cpanel.md`.
- Admin-managed homepage slider: Admin → Settings → Homepage Slider lets an admin add up to 8 slides, upload or pick an image for each (Cloudinary), set an optional link and alt text, and reorder or remove them. The homepage shows the slides; with none configured the standard banner stays. Server-rendered, first image eager, small client script only for autoplay/controls (pauses on hover/focus, off for reduced motion). Stored in `SystemSetting` key `homepage_hero_slides` (no migration).
- Regression guard that fails if English UI text returns in the translated customer-facing files (`src/lib/i18n/bengaliUiGuard.test.ts`).

### Changed
- **Slug fields shape the slug live:** in Admin → Categories and the product form, typing two or more words (e.g. `kashmiri shawl`) immediately shows `kashmiri-shawl` — lowercase, every separator run becomes a single dash — both when typing in the Slug box and when it is auto-filled from the name. A dash you are still typing past is kept; the save-time trimming is unchanged, as is the "English letters or numbers" requirement.
- **Smarter main menu, no sideways scrolling:** on large screens the first 6 links sit inline and the rest open from a "আরও" (More) disclosure (2–3 columns); on phones/tablets a "ক্যাটাগরি" button opens an overlay panel with every link as a 44px+ tap target in two columns, "সব শাল" on top. Both menus close on outside click, Escape and navigation, expose `aria-expanded`, and the current page is highlighted. The header is no taller than before while closed.
- Header polish: a narrower search box and one-line labels so the wishlist, cart, language button and account link no longer wrap.
- Categories added in the admin dashboard now appear on the storefront. The homepage "ক্যাটাগরি অনুযায়ী কিনুন" section, the categories page, the category filter, product breadcrumbs and the sitemap read the database instead of a fixed list of two; every new category gets its own page (`/categories/<slug>`). The two original shawl categories keep their curated Bengali copy and artwork; other categories use the name, description and image entered in the admin (a default image when none). The header menu and footer category links read the same list (cached for 30 seconds, so a new category appears in the menu within about half a minute).
- `server.js` caps Prisma's query-engine worker threads (`TOKIO_WORKER_THREADS`, default 2) before Next.js loads. On the shared host every thread counts toward the 120-process limit, and Prisma opened 48 worker threads per instance (~60 threads each; two instances measured at 119/120 by Hostever). A value already set in the process environment still wins. Guarded by `src/lib/serverThreadCap.test.ts`. The connection pool is unchanged.
- Server start no longer runs `git` to find the build commit (one fewer short-lived process per start). The commit is captured at build time (`PRIYO_BUILD_COMMIT`, CI `GITHUB_SHA`, or `git` during `next build`/`next dev`) and baked into the build; `/api/version` and `X-Priyo-Commit` are unchanged. A regression test (`src/lib/buildInfo.test.ts`) verifies no child process is spawned at server start.
- Login, register, forgot/reset password, verify email, auth validation/server messages and the customer account menu are now in Bengali; Better Auth server messages are localized and raw technical errors are no longer shown.
- Checkout, order confirmation, validation and server messages (stock, coupon, payment, review submit) are now in Bengali; known English domain errors are localized by `localizeCheckoutMessage`, unknown ones pass through unchanged.
- Share block labels ("Link copied", "Share / Copy link") on the product page are now in Bengali.
- Cart and product page UI is now in Bengali (polite "আপনি" tone): cart, cart drawer, empty state, quantity stepper, buy box, tabs, reviews, share, gallery labels, product cards, specification labels.

### Removed
- Non-functional Google/Facebook sign-in buttons (no OAuth was configured) from the login and register forms.

### Fixed
- The header language control now shows **both languages side by side** ("বাংলা"/"বাং" and "EN") with the active one filled — before, the single button named the language you would switch *to*, so an English visitor could think Bengali was selected. Tapping the inactive option switches as before; the pill keeps its size and each option has a 44 px tap target.
- The placeholder homepage slides are redrawn at 1600 × 900 with all text and the "Shop now" pill inside the safe area, so nothing is cut off on phones (16:9 frame), beside the offer poster (~16:9) or in the taller no-poster crop (16:6) — guarded by a regression test. Category cards no longer show a "০টি পণ্য" / "0 products" line for empty categories; the count appears only when there is something to count.
- The `/delivery` and `/wishlist` breadcrumbs no longer show hard-coded English "Home"/"Wishlist" on the Bengali site — they translate through `tr()` like every other page (regression guard added). The admin homepage-slider hint now names the right slide size for each mode: about 1600 × 600 without the offer poster, about 1600 × 900 (16:9, keep text near the centre) with it; the poster card says the same in one line.
- The demo-product notice showed literal `&ldquo;ডেমো&rdquo;` HTML entities (Bengali and English); it now shows real quotation marks. Cart counts use Bengali digits in Bengali mode (cart page, drawer, subtotal). The 404 page is now Bengali by default with an English version. In English mode the checkout button and delivery line translate the payment/delivery names ("Cash on delivery", "Outside Dhaka"), and the wishlist/product-card accessible names are no longer English on the Bengali site.
- A category whose name or slug is only Bengali no longer gets an empty slug (which gave it no page and a broken `/categories/` link on the homepage). The admin form and actions now ask for a slug with English letters or numbers, a rename can no longer blank an existing slug, and the storefront skips any category that already has an empty slug.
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
