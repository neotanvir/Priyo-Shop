import type { Metadata } from "next";
import ListingPage from "@/components/storefront/ListingPage";
import { parseListingQuery, type RawSearchParams } from "@/lib/storefront/listingParams";
import { buildMetadata } from "@/lib/seo";

// Per-request: filters, sorting and live stock all come from the query string.
export const revalidate = 0;

export const metadata: Metadata = buildMetadata({
  title: "সব শাল | প্রিয় শপ (Priyo Shop)",
  description: "মহিলা ও পুরুষের সব শাল দেখুন। ক্যাটাগরি, দাম, রং ও স্টক অনুযায়ী ফিল্টার করুন।",
  path: "/products",
});

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const query = parseListingQuery(await searchParams);
  const category = query.category;

  return (
    <ListingPage
      title="সব শাল"
      titleEn="All Shawls"
      description="মহিলা ও পুরুষের শাল। ক্যাটাগরি, দাম, রং বা স্টক অনুযায়ী ফিল্টার করুন।"
      basePath="/products"
      breadcrumb={[{ label: "হোম", href: "/" }, { label: "সব শাল" }]}
      scope={category ? { kind: "category", slug: category } : { kind: "all" }}
      query={{ ...query, category }}
      showCategoryFilter
      showPriceFilter
    />
  );
}
