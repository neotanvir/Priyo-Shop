import type { Metadata } from "next";
import PageHeader from "@/components/layout/PageHeader";
import CategoryCards from "@/components/storefront/CategoryCards";
import { PRIMARY_CATEGORIES } from "@/lib/storefront/constants";
import { getPrimaryCategoryCounts } from "@/lib/storefront/listing";
import { buildMetadata } from "@/lib/seo";

// Reads live catalogue counts — rendered per request (no database needed at build time).
export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Shawl Categories | Priyo Shop",
  description: "Shop Priyo Shop by category: Kashmiri shawls and wool & winter shawls.",
  path: "/categories",
});

export default async function CategoriesPage() {
  const counts = await getPrimaryCategoryCounts(PRIMARY_CATEGORIES.map((category) => category.slug));

  return (
    <div className="pb-12">
      <PageHeader
        title="Shop by Category"
        description="Choose a shawl category to start browsing."
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Categories" }]}
      />
      <CategoryCards counts={counts} />
    </div>
  );
}
