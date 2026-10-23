import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { storefrontProductWhere } from "@/lib/services/storefrontProductService";
import { COLLECTION_SLUGS } from "@/lib/storefront/constants";
import { getAllStorefrontCategories } from "@/lib/storefront/categories";
import { SITE_URL } from "@/lib/seo";

// Keeps the sitemap bounded; a shop this size will not reach it, but the query
// must never be unbounded.
const SITEMAP_PRODUCT_LIMIT = 5000;

const STATIC_ROUTES = ["", "/about", "/contact", "/delivery", "/returns", "/privacy", "/terms", "/products", "/categories"];

// Reads the database — render per request rather than at build time.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = process.env.DATABASE_URL
    ? await prisma.product.findMany({
        where: storefrontProductWhere(),
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: SITEMAP_PRODUCT_LIMIT,
      })
    : [];

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
  }));
  const categoryEntries: MetadataRoute.Sitemap = (await getAllStorefrontCategories()).map((category) => ({
    url: `${SITE_URL}/categories/${category.slug}`,
    lastModified: new Date(),
  }));
  const collectionEntries: MetadataRoute.Sitemap = Object.values(COLLECTION_SLUGS).map((slug) => ({
    url: `${SITE_URL}/collections/${slug}`,
    lastModified: new Date(),
  }));
  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${SITE_URL}/products/${product.slug}`,
    lastModified: product.updatedAt,
  }));

  return [...staticEntries, ...categoryEntries, ...collectionEntries, ...productEntries];
}
