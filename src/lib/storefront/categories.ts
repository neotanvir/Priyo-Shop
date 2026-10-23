import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { storefrontProductWhere } from "@/lib/services/storefrontProductService";
import {
  buildStorefrontCategories,
  fallbackStorefrontCategories,
  type StorefrontCategory,
} from "./categoryCatalog";

/** Every live category the admin has added, in the admin's order (then by name). */
export const getStorefrontCategories = cache(async (): Promise<StorefrontCategory[]> => {
  if (!process.env.DATABASE_URL) return fallbackStorefrontCategories();

  const rows = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: {
      slug: true,
      name: true,
      description: true,
      imageUrl: true,
      _count: { select: { products: { where: storefrontProductWhere() } } },
    },
  });

  return buildStorefrontCategories(
    rows.map((row) => ({
      slug: row.slug,
      name: row.name,
      description: row.description,
      imageUrl: row.imageUrl,
      productCount: row._count.products,
    })),
  );
});

export async function getStorefrontCategoryBySlug(slug: string): Promise<StorefrontCategory | null> {
  const categories = await getStorefrontCategories();
  return categories.find((category) => category.slug === slug) ?? null;
}

export interface NavCategory {
  slug: string;
  name: string;
}

// The header menu and footer render on every page, so they read a short-lived cached list
// (names only, no product counts) instead of querying on each request. A category the admin
// adds shows up in the menu within NAV_CACHE_TTL_MS.
const NAV_CACHE_TTL_MS = 30_000;
let navCache: { categories: NavCategory[]; expiresAt: number } | null = null;

export async function getNavigationCategories(): Promise<NavCategory[]> {
  if (!process.env.DATABASE_URL) {
    return fallbackStorefrontCategories().map(({ slug, name }) => ({ slug, name }));
  }

  const now = Date.now();
  if (navCache && now < navCache.expiresAt) return navCache.categories;

  const rows = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: { slug: true, name: true, description: true, imageUrl: true },
  });
  const categories = buildStorefrontCategories(rows.map((row) => ({ ...row, productCount: 0 }))).map(
    ({ slug, name }) => ({ slug, name }),
  );
  navCache = { categories, expiresAt: now + NAV_CACHE_TTL_MS };
  return categories;
}
