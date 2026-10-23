import { PRIMARY_CATEGORIES } from "./constants";
import { isSafeImageUrl } from "@/lib/homepage/heroSlides";

/**
 * Storefront categories: pure mapping from database rows to what the pages show (no database
 * access here, so it is testable). The categories an admin adds in the dashboard are the ones
 * customers see. The two original shawl categories keep their curated Bengali copy and artwork;
 * any other category uses the name, description and image the admin entered.
 */
export const DEFAULT_CATEGORY_IMAGE = "/storefront/category-default.svg";

export interface StorefrontCategory {
  id?: string;
  slug: string;
  /** Display name (Bengali for the curated categories, otherwise exactly what the admin typed). */
  name: string;
  /** English name shown beneath the title; empty when there is none. */
  nameEn: string;
  description: string;
  image: string;
  /** Live product count, or null when it is not known (database unavailable). */
  productCount: number | null;
  parentId?: string | null;
  children?: StorefrontCategory[];
}

export interface CategoryRow {
  id?: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
  parentId?: string | null;
}

export function buildStorefrontCategories(rows: readonly CategoryRow[]): StorefrontCategory[] {
  // A category without a usable slug has no page; skip it rather than render a broken link.
  return rows.filter((row) => row.slug.trim() !== "").map((row) => {
    const preset = PRIMARY_CATEGORIES.find((category) => category.slug === row.slug);
    const adminImage = row.imageUrl?.trim() ?? "";
    return {
      id: row.id,
      slug: row.slug,
      name: preset?.name ?? row.name.trim(),
      nameEn: preset?.nameEn ?? "",
      description: preset?.description ?? row.description?.trim() ?? "",
      image: preset?.image ?? (adminImage && isSafeImageUrl(adminImage) ? adminImage : DEFAULT_CATEGORY_IMAGE),
      productCount: row.productCount,
      parentId: row.parentId ?? null,
    };
  });
}

/** Returns true if at least one category has a parentId set (a tree structure exists). */
export function hasCategoryTree(categories: readonly { parentId?: string | null }[]): boolean {
  return categories.some((c) => Boolean(c.parentId));
}

export interface StorefrontCategoryGroup {
  broad: StorefrontCategory;
  children: StorefrontCategory[];
}

export interface StorefrontCategoryTreeResult {
  hasTree: boolean;
  all: StorefrontCategory[];
  topLevel: StorefrontCategory[];
  children: StorefrontCategory[];
  groups: StorefrontCategoryGroup[];
}

/**
 * Builds the complete storefront category tree:
 * - With a tree: broad (top-level) categories roll up their children's product counts (each product
 *   counted once, since each product in MySQL has a single categoryId), and link to their children.
 * - Without a tree: safe fallback where all categories are considered top-level and specific.
 */
export function buildStorefrontCategoryTree(
  categories: readonly StorefrontCategory[],
): StorefrontCategoryTreeResult {
  const treeExists = hasCategoryTree(categories);

  if (!treeExists) {
    return {
      hasTree: false,
      all: [...categories],
      topLevel: [...categories],
      children: [...categories],
      groups: [],
    };
  }

  const childCategories = categories.filter((c) => Boolean(c.parentId));
  const topLevelCategories = categories.filter((c) => !c.parentId);

  // Group children by parentId
  const childrenByParentId = new Map<string, StorefrontCategory[]>();
  for (const child of childCategories) {
    if (!child.parentId) continue;
    const existing = childrenByParentId.get(child.parentId) ?? [];
    existing.push(child);
    childrenByParentId.set(child.parentId, existing);
  }

  // Roll up counts for broad categories (direct count + sum of children's counts)
  const rolledUpTopLevel: StorefrontCategory[] = topLevelCategories.map((broad) => {
    const children = broad.id ? childrenByParentId.get(broad.id) ?? [] : [];
    const directCount = broad.productCount ?? 0;
    const childrenCount = children.reduce((sum, child) => sum + (child.productCount ?? 0), 0);
    const totalCount = broad.productCount === null && children.every((c) => c.productCount === null)
      ? null
      : directCount + childrenCount;

    return {
      ...broad,
      productCount: totalCount,
      children,
    };
  });

  const groups: StorefrontCategoryGroup[] = rolledUpTopLevel.map((broad) => ({
    broad,
    children: broad.children ?? [],
  }));

  // All categories with broad categories carrying their rolled-up counts and attached children
  const all: StorefrontCategory[] = [...rolledUpTopLevel, ...childCategories];

  return {
    hasTree: true,
    all,
    topLevel: rolledUpTopLevel,
    children: childCategories,
    groups,
  };
}

/** Shown only when no database is configured, so a local/CI build still renders. */
export function fallbackStorefrontCategories(): StorefrontCategory[] {
  return PRIMARY_CATEGORIES.map((category) => ({ ...category, productCount: null }));
}
