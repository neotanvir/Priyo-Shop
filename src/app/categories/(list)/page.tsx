import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/layout/PageHeader";
import CategoryCards from "@/components/storefront/CategoryCards";
import Container from "@/components/ui/Container";
import { getStorefrontCategoryTree } from "@/lib/storefront/categories";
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
  const { tr, locale } = await getI18n();
  const tree = await getStorefrontCategoryTree();

  return (
    <div className="pb-12">
      <PageHeader
        title={tr("ক্যাটাগরি")}
        description={tr("একটি ক্যাটাগরি বেছে নিয়ে শাল দেখা শুরু করুন।")}
        breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("ক্যাটাগরি") }]}
      />
      {!tree.hasTree ? (
        <CategoryCards categories={tree.all} />
      ) : (
        <div className="flex flex-col gap-8 py-6 sm:py-8">
          {tree.groups.map((group) => (
            <section key={group.broad.slug} aria-labelledby={`group-${group.broad.slug}`}>
              <Container className="flex flex-col gap-4">
                <div className="flex items-baseline justify-between border-b border-gray-100 pb-2">
                  <div>
                    <h2
                      id={`group-${group.broad.slug}`}
                      lang={locale}
                      className="text-xl font-bold text-ink-900 sm:text-2xl"
                    >
                      <Link
                        href={`/categories/${group.broad.slug}`}
                        className="transition-colors hover:text-primary-700"
                      >
                        {tr(group.broad.name)}
                      </Link>
                    </h2>
                    {group.broad.description && (
                      <p lang={locale} className="mt-1 text-xs text-ink-600 sm:text-sm">
                        {tr(group.broad.description)}
                      </p>
                    )}
                  </div>
                  <Link
                    href={`/categories/${group.broad.slug}`}
                    className="text-xs font-semibold text-primary-600 hover:text-primary-700 sm:text-sm"
                  >
                    {tr("সব দেখুন")} &rarr;
                  </Link>
                </div>
                <CategoryCards categories={group.children} hideHeading />
              </Container>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
