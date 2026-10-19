/**
 * Storefront catalogue constants for Priyo Shop (প্রিয় শপ) — the two primary
 * shawl categories, the dynamic collections, and listing limits. Collections are
 * computed from product data (price / createdAt); products are never
 * duplicated into them. Customer-facing labels are Bengali first, with English
 * alongside where useful.
 */

export const CATEGORY_SLUGS = {
  KASHMIRI: "kashmiri-shawls",
  WOOL_WINTER: "wool-winter-shawls",
} as const;

export interface PrimaryCategory {
  slug: string;
  /** Bengali display name (primary). */
  name: string;
  nameEn: string;
  /** Short, factual blurb — deliberately makes no material or origin claim. */
  description: string;
  /** Small local placeholder artwork (public/). */
  image: string;
}

export const PRIMARY_CATEGORIES: readonly PrimaryCategory[] = [
  {
    slug: CATEGORY_SLUGS.KASHMIRI,
    name: "কাশ্মিরি শাল",
    nameEn: "Kashmiri Shawls",
    description: "মহিলা ও পুরুষ—দুজনের জন্য শালের সংগ্রহ।",
    image: "/storefront/category-kashmiri.svg",
  },
  {
    slug: CATEGORY_SLUGS.WOOL_WINTER,
    name: "উল ও শীতের শাল",
    nameEn: "Wool & Winter Shawls",
    description: "শীতের দিনের জন্য মহিলা ও পুরুষের শাল।",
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

export const COLLECTION_META: Record<CollectionSlug, { title: string; titleEn: string; description: string }> = {
  [COLLECTION_SLUGS.UNDER_500]: {
    title: "৫০০ টাকার নিচে",
    titleEn: "Under BDT 500",
    description: "যেসব শালের বিক্রয়মূল্য ৫০০ টাকার কম।",
  },
  [COLLECTION_SLUGS.NEW_ARRIVALS]: {
    title: "নতুন সংযোজন",
    titleEn: "New Arrivals",
    description: "সম্প্রতি Priyo Shop-এ যোগ হওয়া শাল।",
  },
};

/** Cards per page on listing pages — bounds every listing query. */
export const LISTING_PAGE_SIZE = 12;

/** Cards per product grid on the homepage. */
export const HOME_GRID_SIZE = 8;

/** Upper bound on colour options read for the filter facet. */
export const COLOUR_FACET_LIMIT = 300;

export const SORT_OPTIONS = [
  { id: "newest", label: "নতুন আগে" },
  { id: "price-asc", label: "দাম: কম থেকে বেশি" },
  { id: "price-desc", label: "দাম: বেশি থেকে কম" },
] as const;

export type SortId = (typeof SORT_OPTIONS)[number]["id"];

export const DEFAULT_SORT: SortId = "newest";

/** Variant attribute names treated as "colour" (admin-entered, so matched loosely). */
export const COLOUR_ATTRIBUTE_KEYS = ["Colour", "Color", "colour", "color"] as const;

/** Price bands offered in the filter UI (upper bound exclusive). */
export const PRICE_FILTER_OPTIONS = [
  { id: "250", label: "২৫০ টাকার নিচে", max: 250 },
  { id: "400", label: "৪০০ টাকার নিচে", max: 400 },
  { id: "500", label: "৫০০ টাকার নিচে", max: 500 },
  { id: "750", label: "৭৫০ টাকার নিচে", max: 750 },
] as const;
