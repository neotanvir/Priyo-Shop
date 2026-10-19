/**
 * Storefront catalogue constants for Priyo Shop — the two primary shawl
 * categories, the dynamic collections, and listing limits. Collections are
 * computed from product data (price / createdAt); products are never
 * duplicated into them.
 */

export const CATEGORY_SLUGS = {
  KASHMIRI: "kashmiri-shawls",
  WOOL_WINTER: "wool-winter-shawls",
} as const;

export interface PrimaryCategory {
  slug: string;
  name: string;
  /** Short, factual blurb — deliberately makes no material or origin claim. */
  description: string;
  /** Small local placeholder artwork (public/). */
  image: string;
}

export const PRIMARY_CATEGORIES: readonly PrimaryCategory[] = [
  {
    slug: CATEGORY_SLUGS.KASHMIRI,
    name: "Kashmiri Shawls",
    description: "Kashmiri-style shawls for men and women.",
    image: "/storefront/category-kashmiri.svg",
  },
  {
    slug: CATEGORY_SLUGS.WOOL_WINTER,
    name: "Wool & Winter Shawls",
    description: "Warm everyday winter shawls for men and women.",
    image: "/storefront/category-winter.svg",
  },
];

/** "Under BDT 500" collection: actual selling price strictly below this amount. */
export const UNDER_PRICE_LIMIT = 500;

/** "New Arrivals" collection: products created within this many days. */
export const NEW_ARRIVAL_DAYS = 30;

export const COLLECTION_SLUGS = {
  UNDER_500: "under-500",
  NEW_ARRIVALS: "new-arrivals",
} as const;

export type CollectionSlug = (typeof COLLECTION_SLUGS)[keyof typeof COLLECTION_SLUGS];

export const COLLECTION_META: Record<CollectionSlug, { title: string; description: string }> = {
  [COLLECTION_SLUGS.UNDER_500]: {
    title: "Under BDT 500",
    description: "Shawls priced below ৳500 — affordable winter wear.",
  },
  [COLLECTION_SLUGS.NEW_ARRIVALS]: {
    title: "New Arrivals",
    description: "The latest shawls added to Priyo Shop.",
  },
};

/** Cards per page on listing pages — bounds every listing query. */
export const LISTING_PAGE_SIZE = 12;

/** Cards per product grid on the homepage. */
export const HOME_GRID_SIZE = 8;

/** Upper bound on colour options read for the filter facet. */
export const COLOUR_FACET_LIMIT = 300;

export const SORT_OPTIONS = [
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
] as const;

export type SortId = (typeof SORT_OPTIONS)[number]["id"];

export const DEFAULT_SORT: SortId = "newest";

/** Variant attribute names treated as "colour" (admin-entered, so matched loosely). */
export const COLOUR_ATTRIBUTE_KEYS = ["Colour", "Color", "colour", "color"] as const;

/** Price bands offered in the filter UI (upper bound exclusive). */
export const PRICE_FILTER_OPTIONS = [
  { id: "250", label: "Under ৳250", max: 250 },
  { id: "400", label: "Under ৳400", max: 400 },
  { id: "500", label: "Under ৳500", max: 500 },
  { id: "750", label: "Under ৳750", max: 750 },
] as const;
