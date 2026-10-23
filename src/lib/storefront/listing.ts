import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  STOREFRONT_PRODUCT_SELECT,
  storefrontProductService,
  storefrontProductWhere,
  type PrismaProductWithRelations,
} from "@/lib/services/storefrontProductService";
import type { Product } from "@/lib/types";
import {
  COLOUR_ATTRIBUTE_KEYS,
  COLOUR_FACET_LIMIT,
  LISTING_PAGE_SIZE,
  NEW_ARRIVAL_DAYS,
  UNDER_PRICE_LIMIT,
} from "./constants";
import { totalPagesFor, type ListingQuery } from "./listingParams";

/**
 * Bounded, server-side catalogue queries for every storefront listing
 * (all shawls, categories, collections, search). Filtering, sorting and
 * pagination all happen in the database — never by loading the catalogue
 * into the client.
 */

export type ListingScope =
  | { kind: "all" }
  | { kind: "category"; slug: string; childSlugs?: string[] }
  | { kind: "under"; limit: number }
  | { kind: "new"; days: number };

export const SCOPE_UNDER_500: ListingScope = { kind: "under", limit: UNDER_PRICE_LIMIT };
export const SCOPE_NEW_ARRIVALS: ListingScope = { kind: "new", days: NEW_ARRIVAL_DAYS };

export const DEFAULT_LISTING_QUERY: ListingQuery = {
  q: "",
  category: "",
  maxPrice: null,
  colour: "",
  inStockOnly: false,
  sort: "newest",
  page: 1,
};

function scopeWhere(scope: ListingScope, now: Date): Prisma.ProductWhereInput {
  switch (scope.kind) {
    case "category":
      if (scope.childSlugs && scope.childSlugs.length > 0) {
        return { category: { slug: { in: [scope.slug, ...scope.childSlugs] } } };
      }
      return { category: { slug: scope.slug } };
    case "under":
      // "Below BDT 500" — the actual selling price, strictly less than the limit.
      return { price: { lt: scope.limit } };
    case "new":
      return { createdAt: { gte: new Date(now.getTime() - scope.days * 86_400_000) } };
    default:
      return {};
  }
}

function colourWhere(colour: string): Prisma.ProductWhereInput {
  return {
    OR: COLOUR_ATTRIBUTE_KEYS.map((key) => ({
      variants: { some: { attributes: { path: `$.${key}`, equals: colour } } },
    })),
  };
}

/** Pure `where` builder (exported for unit tests). */
export function buildListingWhere(
  query: ListingQuery,
  scope: ListingScope,
  now: Date = new Date(),
  options: { ignoreColour?: boolean } = {},
): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [scopeWhere(scope, now)];

  if (query.category && scope.kind !== "category") {
    and.push({ category: { slug: query.category } });
  }
  if (query.maxPrice != null) {
    and.push({ price: { lt: query.maxPrice } });
  }
  if (query.q) {
    and.push({
      OR: [
        { name: { contains: query.q } },
        { slug: { contains: query.q } },
        { description: { contains: query.q } },
      ],
    });
  }
  if (query.colour && !options.ignoreColour) {
    and.push(colourWhere(query.colour));
  }
  if (query.inStockOnly) {
    and.push({ variants: { some: { inventory: { quantity: { gt: 0 } } } } });
  }

  return { ...storefrontProductWhere(), AND: and };
}

export function buildListingOrderBy(sort: ListingQuery["sort"]): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ price: "asc" }, { createdAt: "desc" }, { id: "asc" }];
    case "price-desc":
      return [{ price: "desc" }, { createdAt: "desc" }, { id: "asc" }];
    default:
      return [{ createdAt: "desc" }, { id: "desc" }];
  }
}

export interface ListingResult {
  products: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const EMPTY_RESULT: ListingResult = { products: [], total: 0, page: 1, pageSize: LISTING_PAGE_SIZE, totalPages: 1 };

export async function queryStorefrontListing(
  query: ListingQuery,
  scope: ListingScope = { kind: "all" },
  pageSize: number = LISTING_PAGE_SIZE,
): Promise<ListingResult> {
  if (!process.env.DATABASE_URL) return { ...EMPTY_RESULT, page: query.page };

  const where = buildListingWhere(query, scope);
  const total = await prisma.product.count({ where });
  const totalPages = totalPagesFor(total, pageSize);
  // A page beyond the end is clamped rather than returning an empty grid.
  const page = Math.min(query.page, totalPages);

  const rows = await prisma.product.findMany({
    where,
    select: STOREFRONT_PRODUCT_SELECT,
    orderBy: buildListingOrderBy(query.sort),
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return {
    products: rows.map((row) => storefrontProductService.mapPrismaToProduct(row as unknown as PrismaProductWithRelations)),
    total,
    page,
    pageSize,
    totalPages,
  };
}

/** Distinct colour values across the products in scope — bounded read for the filter facet. */
export async function getColourOptions(query: ListingQuery, scope: ListingScope): Promise<string[]> {
  if (!process.env.DATABASE_URL) return [];

  const rows = await prisma.productVariant.findMany({
    where: { product: buildListingWhere({ ...query, colour: "" }, scope, new Date(), { ignoreColour: true }) },
    select: { attributes: true },
    take: COLOUR_FACET_LIMIT,
  });

  const seen = new Map<string, string>();
  for (const row of rows) {
    const attributes = row.attributes;
    if (!attributes || typeof attributes !== "object" || Array.isArray(attributes)) continue;
    for (const key of COLOUR_ATTRIBUTE_KEYS) {
      const value = (attributes as Record<string, unknown>)[key];
      if (typeof value === "string" && value.trim()) {
        const trimmed = value.trim();
        const folded = trimmed.toLowerCase();
        if (!seen.has(folded)) seen.set(folded, trimmed);
      }
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

export async function getUnderPriceProducts(limit: number): Promise<Product[]> {
  const result = await queryStorefrontListing(DEFAULT_LISTING_QUERY, SCOPE_UNDER_500, limit);
  return result.products;
}

export async function getNewArrivalProducts(limit: number): Promise<Product[]> {
  const result = await queryStorefrontListing(DEFAULT_LISTING_QUERY, SCOPE_NEW_ARRIVALS, limit);
  return result.products;
}

/** Category rows that actually exist and are live — used to hide category cards with no backing data. */
export async function getPrimaryCategoryCounts(slugs: readonly string[]): Promise<Record<string, number>> {
  if (!process.env.DATABASE_URL) return {};
  const rows = await prisma.category.findMany({
    where: { slug: { in: [...slugs] }, deletedAt: null },
    select: { slug: true, _count: { select: { products: { where: storefrontProductWhere() } } } },
  });
  return Object.fromEntries(rows.map((row) => [row.slug, row._count.products]));
}
