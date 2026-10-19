# Architecture

## Layout

```
src/app/                 App Router routes
  page.tsx               Homepage (hero, categories, Under BDT 500, New Arrivals, benefits)
  products/              All Shawls listing + /products/[slug] detail
  categories/            Category index + /categories/[slug]
  collections/[slug]/    under-500 and new-arrivals (dynamic collections)
  search/                Search results (plain GET form, no client JS)
  cart, checkout/        Cart and checkout (guest or signed-in, cash on delivery)
  profile, wishlist/     Customer area
  admin/                 Admin panel (products, orders, customers, coupons, reports, media, settings)
  actions/               Server actions (storefront checkout, admin catalog/orders/users/settings)
src/components/
  storefront/            Hero, category cards, product grid/section, filters, pagination, benefits
  layout/                Header, nav, search bar, footer, mobile bottom navigation
  home/                  ProductCard and its parts (shared by every grid)
src/lib/storefront/      constants.ts, listingParams.ts (URL → query), listing.ts (bounded Prisma queries)
src/lib/services/        orderService, storefrontProductService, inventory, notifications
src/lib/repositories/    Prisma repositories
prisma/                  schema.prisma (MySQL), migrations/, seed.ts
```

## Storefront design

- **Everything renders per request** (`export const dynamic = "force-dynamic"` in the
  root layout): the shell reads settings and the viewer session, and listings show
  live stock. `next build` therefore needs no database connection.
- **Listings are server-side and bounded.** `parseListingQuery()` sanitises the URL;
  `queryStorefrontListing()` runs one `count` and one paginated `findMany`
  (12 per page) with the filters, sort and scope applied in SQL. The client never
  receives the catalogue.
- **Filters** are a plain GET form (`ListingFilters`) — category, price band,
  colour, in-stock only, sort (newest / price asc / price desc). Colour reads the
  variant `attributes` JSON (`Colour`/`Color` key) via a JSONPath filter.
- **Collections are computed, not stored.** *Under BDT 500* = `price < 500` on the
  real selling price; *New Arrivals* = `createdAt` within 30 days. A product is never
  duplicated into a collection. The homepage hides New Arrivals when empty and falls
  back to curated "featured" placements if any exist.
- **Categories**: `kashmiri-shawls` and `wool-winter-shawls` (see
  `src/lib/storefront/constants.ts`).
- **Demo data**: products with `isDemo = true` show a "Demo" badge and a notice;
  artwork is tiny local SVG under `public/demo/`.
- **Search** is a GET form to `/search?q=` (name / slug / description `contains`).
- Client JavaScript is limited to cart/auth/wishlist providers, the cart drawer,
  the mobile bottom navigation and checkout.

## Pricing

Single retail price: `Product.price` (variants may override via
`ProductVariant.price`), optional `compareAtPrice` for strike-through, and an
internal `cost` used only by admin reports. There is no reseller/MSP/base price.
