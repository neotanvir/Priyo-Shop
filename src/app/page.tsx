import type { Metadata } from "next";
import HeroBanner from "@/components/storefront/HeroBanner";
import CategoryCards from "@/components/storefront/CategoryCards";
import ProductSection from "@/components/storefront/ProductSection";
import BenefitsSection from "@/components/storefront/BenefitsSection";
import { storefrontProductService } from "@/lib/services/storefrontProductService";
import { getPlacedProductIds } from "@/lib/services/homepagePlacementQueries";
import { getNewArrivalProducts, getPrimaryCategoryCounts, getUnderPriceProducts } from "@/lib/storefront/listing";
import {
  COLLECTION_SLUGS,
  HOME_GRID_SIZE,
  PRIMARY_CATEGORIES,
  UNDER_PRICE_LIMIT,
} from "@/lib/storefront/constants";
import { buildMetadata } from "@/lib/seo";
import type { Product } from "@/lib/types";

export const metadata: Metadata = buildMetadata({
  title: "Priyo Shop | Affordable Shawls in Bangladesh",
  description:
    "Shop affordable shawls for men and women. Browse Kashmiri shawls and wool & winter shawls, with a collection priced under ৳500. Cash on delivery.",
  path: "/",
});

// Live stock and prices — rendered per request.
export const revalidate = 0;

/** Curated "featured" rail (admin Homepage Manager) — used only when there are no new arrivals. */
async function getFeaturedFallback(): Promise<Product[]> {
  const ids = await getPlacedProductIds("FEATURED", HOME_GRID_SIZE);
  if (ids.length === 0) return [];
  const products = await storefrontProductService.getStorefrontProductsByIds(ids);
  const byId = new Map(products.map((product) => [product.id, product]));
  return ids.map((id) => byId.get(id)).filter((product): product is Product => Boolean(product));
}

export default async function Home() {
  const [counts, underProducts, newArrivals] = await Promise.all([
    getPrimaryCategoryCounts(PRIMARY_CATEGORIES.map((category) => category.slug)),
    getUnderPriceProducts(HOME_GRID_SIZE),
    getNewArrivalProducts(HOME_GRID_SIZE),
  ]);

  // "New Arrivals" is hidden when nothing qualifies; featured products fill in
  // only when there is curated data for them.
  const fourthSection =
    newArrivals.length > 0
      ? {
          id: "new-arrivals-heading",
          title: "New Arrivals",
          subtitle: "Recently added to the shop",
          href: `/collections/${COLLECTION_SLUGS.NEW_ARRIVALS}`,
          products: newArrivals,
        }
      : {
          id: "featured-heading",
          title: "Featured Shawls",
          subtitle: "Picked by the Priyo Shop team",
          href: "/products",
          products: await getFeaturedFallback(),
        };

  return (
    <>
      <HeroBanner />
      <CategoryCards counts={counts} />
      <ProductSection
        id="under-500-heading"
        title={`Under BDT ${UNDER_PRICE_LIMIT}`}
        subtitle="Shawls priced below ৳500"
        viewAllHref={`/collections/${COLLECTION_SLUGS.UNDER_500}`}
        products={underProducts}
        eagerCount={4}
      />
      <ProductSection
        id={fourthSection.id}
        title={fourthSection.title}
        subtitle={fourthSection.subtitle}
        viewAllHref={fourthSection.href}
        products={fourthSection.products}
      />
      <BenefitsSection />
    </>
  );
}
