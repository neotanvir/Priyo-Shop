import type { NavLink } from "@/lib/types";
import { CATEGORY_SLUGS, COLLECTION_SLUGS } from "@/lib/storefront/constants";

/** A category as the header menu and footer need it. */
export interface NavCategoryInput {
  slug: string;
  name: string;
}

/** Shorter menu labels for a few curated categories (the page itself keeps the full name). */
const MENU_LABEL_OVERRIDES: Record<string, string> = {
  [CATEGORY_SLUGS.WOOL_WINTER]: "উল/শীতের শাল",
};

/**
 * Primary storefront navigation (desktop bar and mobile scroller): every category the admin
 * has added sits between "all shawls" and the collections. Cart and Account live in the header
 * actions.
 */
export function buildPrimaryNavLinks(categories: readonly NavCategoryInput[]): NavLink[] {
  return [
    { label: "হোম", href: "/" },
    { label: "সব শাল", href: "/products" },
    ...categories.map((category) => ({
      label: MENU_LABEL_OVERRIDES[category.slug] ?? category.name,
      href: `/categories/${category.slug}`,
    })),
    { label: "৫০০ টাকার নিচে", href: `/collections/${COLLECTION_SLUGS.UNDER_500}` },
    { label: "খুঁজুন", href: "/search" },
  ];
}

/** The footer's "shop" column: all shawls, every category, then the collections. */
export function buildFooterShopLinks(categories: readonly NavCategoryInput[]): NavLink[] {
  return [
    { label: "সব শাল", href: "/products" },
    ...categories.map((category) => ({ label: category.name, href: `/categories/${category.slug}` })),
    { label: "৫০০ টাকার নিচে", href: `/collections/${COLLECTION_SLUGS.UNDER_500}` },
  ];
}
