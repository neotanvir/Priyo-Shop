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
