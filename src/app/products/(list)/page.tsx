import type { Metadata } from "next";
import ListingPage from "@/components/storefront/ListingPage";
import { parseListingQuery, type RawSearchParams } from "@/lib/storefront/listingParams";
import { buildMetadata } from "@/lib/seo";

// Per-request: filters, sorting and live stock all come from the query string.
export const revalidate = 0;

export const metadata: Metadata = buildMetadata({
  title: "All Shawls | Priyo Shop",
  description: "Browse all shawls for men and women. Filter by category, price, colour and availability.",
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
      title="All Shawls"
      description="Shawls for men and women. Use the filters to narrow by category, price, colour or availability."
      basePath="/products"
      breadcrumb={[{ label: "Home", href: "/" }, { label: "All Shawls" }]}
      scope={category ? { kind: "category", slug: category } : { kind: "all" }}
      query={{ ...query, category }}
      showCategoryFilter
      showPriceFilter
    />
  );
}
