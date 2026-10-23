import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { storefrontProductWhere } from "@/lib/services/storefrontProductService";
import {
  buildStorefrontCategories,
  buildStorefrontCategoryTree,
  fallbackStorefrontCategories,
  type StorefrontCategory,
  type StorefrontCategoryTreeResult,
} from "./categoryCatalog";

/** Complete storefront category tree with rolled-up product counts. */
export const getStorefrontCategoryTree = cache(async (): Promise<StorefrontCategoryTreeResult> => {
  if (!process.env.DATABASE_URL) {
    return buildStorefrontCategoryTree(fallbackStorefrontCategories());
  }

  const rows = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      imageUrl: true,
      parentId: true,
      _count: { select: { products: { where: storefrontProductWhere() } } },
    },
  });

  const categories = buildStorefrontCategories(
    rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      imageUrl: row.imageUrl,
      parentId: row.parentId,
      productCount: row._count.products,
    })),
  );

  return buildStorefrontCategoryTree(categories);
});

/** All live categories (broad categories with rolled-up counts & children, plus child categories). */
export const getAllStorefrontCategories = cache(async (): Promise<StorefrontCategory[]> => {
  const tree = await getStorefrontCategoryTree();
  return tree.all;
});

/**
 * Categories shown in the middle section of the homepage ("ক্যাটাগরি অনুযায়ী কিনুন"):
 * - With a tree: show ONLY child (specific) categories, including empty ones, in position order.
 *   Broad categories are not repeated there.
 * - Without a tree: show all categories in position order.
 */
export const getStorefrontCategories = cache(async (): Promise<StorefrontCategory[]> => {
  const tree = await getStorefrontCategoryTree();
  return tree.children;
});

export async function getStorefrontCategoryBySlug(slug: string): Promise<StorefrontCategory | null> {
  const all = await getAllStorefrontCategories();
  return all.find((category) => category.slug === slug) ?? null;
}

export interface NavCategory {
  slug: string;
  name: string;
  hasTree?: boolean;
}

// The header menu and footer render on every page, so they read a short-lived cached list
// (names only, no product counts) instead of querying on each request. A category the admin
// adds shows up in the menu within NAV_CACHE_TTL_MS.
const NAV_CACHE_TTL_MS = 30_000;
let navCache: { categories: NavCategory[]; expiresAt: number } | null = null;

export async function getNavigationCategories(): Promise<NavCategory[]> {
  if (!process.env.DATABASE_URL) {
    return fallbackStorefrontCategories().map(({ slug, name }) => ({ slug, name, hasTree: false }));
  }

  const now = Date.now();
  if (navCache && now < navCache.expiresAt) return navCache.categories;

  const rows = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: { id: true, slug: true, name: true, description: true, imageUrl: true, parentId: true },
  });

  const raw = buildStorefrontCategories(rows.map((row) => ({ ...row, productCount: 0 })));
  const tree = buildStorefrontCategoryTree(raw);

  // With a tree, only top-level categories appear in the header menu and footer shop links.
  const targetCategories = tree.hasTree ? tree.topLevel : tree.all;
  const categories: NavCategory[] = targetCategories.map(({ slug, name }) => ({
    slug,
    name,
    hasTree: tree.hasTree,
  }));
  (categories as unknown as { hasTree: boolean }).hasTree = tree.hasTree;

  navCache = { categories, expiresAt: now + NAV_CACHE_TTL_MS };
  return categories;
}
