import type { Metadata } from "next";
import PageHeader from "@/components/layout/PageHeader";
import CategoryCards from "@/components/storefront/CategoryCards";
import { getStorefrontCategories } from "@/lib/storefront/categories";
import { buildMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n/server";

// Reads live catalogue counts — rendered per request (no database needed at build time).
export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "শালের ক্যাটাগরি | প্রিয় শপ (Priyo Shop)",
  description: "কাশ্মিরি শাল এবং উল ও শীতের শাল—ক্যাটাগরি অনুযায়ী কিনুন।",
  path: "/categories",
});

export default async function CategoriesPage() {
  const { tr } = await getI18n();
  const categories = await getStorefrontCategories();

  return (
    <div className="pb-12">
      <PageHeader
        title={tr("ক্যাটাগরি")}
        description={tr("একটি ক্যাটাগরি বেছে নিয়ে শাল দেখা শুরু করুন।")}
        breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("ক্যাটাগরি") }]}
      />
      <CategoryCards categories={categories} />
    </div>
  );
}
