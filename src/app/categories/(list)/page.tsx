import type { Metadata } from "next";
import PageHeader from "@/components/layout/PageHeader";
import CategoryCards from "@/components/storefront/CategoryCards";
import { PRIMARY_CATEGORIES } from "@/lib/storefront/constants";
import { getPrimaryCategoryCounts } from "@/lib/storefront/listing";
import { buildMetadata } from "@/lib/seo";

// Reads live catalogue counts — rendered per request (no database needed at build time).
export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "শালের ক্যাটাগরি | প্রিয় শপ (Priyo Shop)",
  description: "কাশ্মিরি শাল এবং উল ও শীতের শাল—ক্যাটাগরি অনুযায়ী কিনুন।",
  path: "/categories",
});

export default async function CategoriesPage() {
  const counts = await getPrimaryCategoryCounts(PRIMARY_CATEGORIES.map((category) => category.slug));

  return (
    <div className="pb-12">
      <PageHeader
        title="ক্যাটাগরি"
        description="একটি ক্যাটাগরি বেছে নিয়ে শাল দেখা শুরু করুন।"
        breadcrumb={[{ label: "হোম", href: "/" }, { label: "ক্যাটাগরি" }]}
      />
      <CategoryCards counts={counts} />
    </div>
  );
}
