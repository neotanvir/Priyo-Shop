import type { Metadata } from "next";
import HeroSlider from "@/components/storefront/HeroSlider";
import CategoryCards from "@/components/storefront/CategoryCards";
import ProductSection from "@/components/storefront/ProductSection";
import BenefitsSection from "@/components/storefront/BenefitsSection";
import { storefrontProductService } from "@/lib/services/storefrontProductService";
import { getPlacedProductIds } from "@/lib/services/homepagePlacementQueries";
import { getNewArrivalProducts, getUnderPriceProducts } from "@/lib/storefront/listing";
import { getStorefrontCategories } from "@/lib/storefront/categories";
import { COLLECTION_SLUGS, HOME_GRID_SIZE } from "@/lib/storefront/constants";
import { buildMetadata } from "@/lib/seo";
import { getHeroSlides } from "@/lib/homepage/heroSlidesStore";
import { getHeroPoster } from "@/lib/homepage/heroPosterStore";
import type { Product } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = buildMetadata({
  title: "প্রিয় শপ | Priyo Shop — সাশ্রয়ী শাল",
  description:
    "মহিলা ও পুরুষের জন্য সাশ্রয়ী দামের শাল। কাশ্মিরি শাল, উল ও শীতের শাল এবং ৫০০ টাকার নিচের সংগ্রহ। Affordable shawls in Bangladesh.",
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
  const { tr } = await getI18n();
  const [categories, underProducts, newArrivals, heroSlides, heroPoster] = await Promise.all([
    getStorefrontCategories(),
    getUnderPriceProducts(HOME_GRID_SIZE),
    getNewArrivalProducts(HOME_GRID_SIZE),
    // A slider read problem must never break the homepage: fall back to the standard banner.
    getHeroSlides().catch(() => []),
    // Same safety for the optional offer poster beside the slider.
    getHeroPoster().catch(() => null),
  ]);

  // "New Arrivals" is hidden when nothing qualifies; featured products fill in
  // only when there is curated data for them.
  const fourthSection =
    newArrivals.length > 0
      ? {
          id: "new-arrivals-heading",
          title: tr("নতুন সংযোজন"),
          subtitle: tr("সম্প্রতি দোকানে যোগ হয়েছে"),
          href: `/collections/${COLLECTION_SLUGS.NEW_ARRIVALS}`,
          products: newArrivals,
        }
      : {
          id: "featured-heading",
          title: tr("বাছাই করা শাল"),
          subtitle: tr("Priyo Shop-এর পছন্দের সংগ্রহ"),
          href: "/products",
          products: await getFeaturedFallback(),
        };

  return (
    <>
      <HeroSlider slides={heroSlides} poster={heroPoster} />
      <CategoryCards categories={categories} />
      <ProductSection
        id="under-500-heading"
        title={tr("৫০০ টাকার নিচে")}
        subtitle={tr("যেসব শালের দাম ৫০০ টাকার কম")}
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
