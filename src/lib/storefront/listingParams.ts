import { DEFAULT_SORT, LISTING_PAGE_SIZE, SORT_OPTIONS, type SortId } from "./constants";

/**
 * Pure parsing / serialising of listing query-string state. Kept free of
 * server imports so it can be unit-tested and shared between the filter form,
 * pagination links and the data layer. All values are sanitised — the URL is
 * untrusted input.
 */

export interface ListingQuery {
  /** Free-text search over product name / slug / description. */
  q: string;
  /** Slug of a primary category; empty = all. */
  category: string;
  /** Exclusive upper price bound in BDT; null = no bound. */
  maxPrice: number | null;
  /** Exact colour value as entered on the product variants; empty = any. */
  colour: string;
  inStockOnly: boolean;
  sort: SortId;
  /** 1-based page number. */
  page: number;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

const MAX_TEXT_LENGTH = 60;
const MAX_PRICE_LIMIT = 1_000_000;
const MAX_PAGE = 500;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function cleanText(value: string): string {
  // Collapse whitespace and strip control characters; length-bound.
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
}

export function parseListingQuery(params: RawSearchParams): ListingQuery {
  const sortRaw = first(params.sort);
  const sort = (SORT_OPTIONS.find((option) => option.id === sortRaw)?.id ?? DEFAULT_SORT) as SortId;

  const priceRaw = Number(first(params.price));
  const maxPrice =
    Number.isFinite(priceRaw) && priceRaw > 0 && priceRaw <= MAX_PRICE_LIMIT ? Math.floor(priceRaw) : null;

  const pageRaw = Number.parseInt(first(params.page), 10);
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.min(pageRaw, MAX_PAGE) : 1;

  const category = cleanText(first(params.category)).toLowerCase();

  return {
    q: cleanText(first(params.q)),
    category: /^[a-z0-9-]+$/.test(category) ? category : "",
    maxPrice,
    colour: cleanText(first(params.colour)),
    inStockOnly: first(params.stock) === "in",
    sort,
    page,
  };
}

/** Serialises a query back to a URLSearchParams, omitting defaults. */
export function listingQueryToSearchParams(
  query: Partial<ListingQuery>,
  options: { omit?: ReadonlyArray<keyof ListingQuery> } = {},
): URLSearchParams {
  const params = new URLSearchParams();
  const skip = new Set(options.omit ?? []);
  if (query.q && !skip.has("q")) params.set("q", query.q);
  if (query.category && !skip.has("category")) params.set("category", query.category);
  if (query.maxPrice != null && !skip.has("maxPrice")) params.set("price", String(query.maxPrice));
  if (query.colour && !skip.has("colour")) params.set("colour", query.colour);
  if (query.inStockOnly && !skip.has("inStockOnly")) params.set("stock", "in");
  if (query.sort && query.sort !== DEFAULT_SORT && !skip.has("sort")) params.set("sort", query.sort);
  if (query.page && query.page > 1 && !skip.has("page")) params.set("page", String(query.page));
  return params;
}

/** Builds `${path}?${query}` (no trailing `?` when the query is empty). */
export function listingHref(
  path: string,
  query: Partial<ListingQuery>,
  options: { omit?: ReadonlyArray<keyof ListingQuery> } = {},
): string {
  const qs = listingQueryToSearchParams(query, options).toString();
  return qs ? `${path}?${qs}` : path;
}

export function totalPagesFor(total: number, pageSize: number = LISTING_PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize));
}
