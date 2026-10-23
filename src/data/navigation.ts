import type { NavLink } from "@/lib/types";
import { CATEGORY_SLUGS, COLLECTION_SLUGS } from "@/lib/storefront/constants";

/** A category as the header menu and footer need it. */
export interface NavCategoryInput {
  slug: string;
  name: string;
  hasTree?: boolean;
}

/** Shorter menu labels for a few curated categories (the page itself keeps the full name). */
const MENU_LABEL_OVERRIDES: Record<string, string> = {
  [CATEGORY_SLUGS.WOOL_WINTER]: "উল/শীতের শাল",
};

/** How many primary links show inline on large screens before the "আরও" disclosure. */
export const PRIMARY_NAV_INLINE_COUNT = 6;

function detectCategoryTree(
  categories: readonly NavCategoryInput[],
  options?: { hasTree?: boolean },
): boolean {
  if (options?.hasTree !== undefined) return options.hasTree;
  if ((categories as { hasTree?: boolean }).hasTree !== undefined) {
    return Boolean((categories as { hasTree?: boolean }).hasTree);
  }
  return categories.some((category) => Boolean(category.hasTree));
}

/**
 * Primary storefront navigation (desktop bar and mobile panel):
 * - With a tree: হোম, broad categories (by position), then "সব শাল", then ৫০০ টাকার নিচে and খুঁজুন.
 * - Without a tree (default): হোম, "সব শাল", categories, ৫০০ টাকার নিচে and খুঁজুন.
 */
export function buildPrimaryNavLinks(
  categories: readonly NavCategoryInput[],
  options?: { hasTree?: boolean },
): NavLink[] {
  const hasTree = detectCategoryTree(categories, options);
  const categoryLinks: NavLink[] = categories.map((category) => ({
    label: MENU_LABEL_OVERRIDES[category.slug] ?? category.name,
    href: `/categories/${category.slug}`,
  }));

  if (hasTree) {
    return [
      { label: "হোম", href: "/" },
      ...categoryLinks,
      { label: "সব শাল", href: "/products" },
      { label: "৫০০ টাকার নিচে", href: `/collections/${COLLECTION_SLUGS.UNDER_500}` },
      { label: "খুঁজুন", href: "/search" },
    ];
  }

  return [
    { label: "হোম", href: "/" },
    { label: "সব শাল", href: "/products" },
    ...categoryLinks,
    { label: "৫০০ টাকার নিচে", href: `/collections/${COLLECTION_SLUGS.UNDER_500}` },
    { label: "খুঁজুন", href: "/search" },
  ];
}

/** Desktop split: the first links render inline, the rest go behind "আরও" (no overflow = no disclosure). */
export function splitPrimaryNavLinks(links: readonly NavLink[]): { inline: NavLink[]; overflow: NavLink[] } {
  return {
    inline: links.slice(0, PRIMARY_NAV_INLINE_COUNT),
    overflow: links.slice(PRIMARY_NAV_INLINE_COUNT),
  };
}

/**
 * The footer's "shop" column:
 * - With a tree: broad categories + সব শাল + ৫০০ টাকার নিচে
 * - Without a tree: all shawls, every category, then the collections
 */
export function buildFooterShopLinks(
  categories: readonly NavCategoryInput[],
  options?: { hasTree?: boolean },
): NavLink[] {
  const hasTree = detectCategoryTree(categories, options);
  const categoryLinks: NavLink[] = categories.map((category) => ({
    label: category.name,
    href: `/categories/${category.slug}`,
  }));

  if (hasTree) {
    return [
      ...categoryLinks,
      { label: "সব শাল", href: "/products" },
      { label: "৫০০ টাকার নিচে", href: `/collections/${COLLECTION_SLUGS.UNDER_500}` },
    ];
  }

  return [
    { label: "সব শাল", href: "/products" },
    ...categoryLinks,
    { label: "৫০০ টাকার নিচে", href: `/collections/${COLLECTION_SLUGS.UNDER_500}` },
  ];
}
