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
  slug: string;
  /** Display name (Bengali for the curated categories, otherwise exactly what the admin typed). */
  name: string;
  /** English name shown beneath the title; empty when there is none. */
  nameEn: string;
  description: string;
  image: string;
  /** Live product count, or null when it is not known (database unavailable). */
  productCount: number | null;
}

export interface CategoryRow {
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
}

export function buildStorefrontCategories(rows: readonly CategoryRow[]): StorefrontCategory[] {
  // A category without a usable slug has no page; skip it rather than render a broken link.
  return rows.filter((row) => row.slug.trim() !== "").map((row) => {
    const preset = PRIMARY_CATEGORIES.find((category) => category.slug === row.slug);
    const adminImage = row.imageUrl?.trim() ?? "";
    return {
      slug: row.slug,
      name: preset?.name ?? row.name.trim(),
      nameEn: preset?.nameEn ?? "",
      description: preset?.description ?? row.description?.trim() ?? "",
      image: preset?.image ?? (adminImage && isSafeImageUrl(adminImage) ? adminImage : DEFAULT_CATEGORY_IMAGE),
      productCount: row.productCount,
    };
  });
}

/** Shown only when no database is configured, so a local/CI build still renders. */
export function fallbackStorefrontCategories(): StorefrontCategory[] {
  return PRIMARY_CATEGORIES.map((category) => ({ ...category, productCount: null }));
}
