import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/ui/Container";
import ListingPage from "@/components/storefront/ListingPage";
import { getStorefrontCategoryBySlug } from "@/lib/storefront/categories";
import { parseListingQuery, type RawSearchParams } from "@/lib/storefront/listingParams";
import { buildMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n/server";

export const revalidate = 0;

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { tr } = await getI18n();
  const { slug } = await params;
  const category = await getStorefrontCategoryBySlug(slug);
  if (!category) return { title: "Category not found | Priyo Shop" };
  return buildMetadata({
    title: tr("{0}{1} | প্রিয় শপ", { 0: category.name, 1: category.nameEn ? ` (${category.nameEn})` : "" }),
    description: category.description || tr("{0} — প্রিয় শপ", { 0: category.name }),
    path: `/categories/${category.slug}`,
  });
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { tr, locale } = await getI18n();
  const { slug } = await params;
  const category = await getStorefrontCategoryBySlug(slug);
  if (!category) notFound();

  const query = parseListingQuery(await searchParams);
  const childCategories = category.children ?? [];
  const childSlugs = childCategories.map((c) => c.slug);

  return (
    <div>
      {childCategories.length > 0 && (
        <div className="border-b border-gray-100 bg-white py-3">
          <Container className="flex flex-wrap items-center gap-2">
            <span lang={locale} className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              {tr("উপ-ক্যাটাগরি:")}
            </span>
            {childCategories.map((child) => (
              <Link
                key={child.slug}
                href={`/categories/${child.slug}`}
                className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-ink-800 transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
              >
                {tr(child.name)}
              </Link>
            ))}
          </Container>
        </div>
      )}
      <ListingPage
        title={tr(category.name)}
        titleEn={locale === "bn" ? category.nameEn || undefined : undefined}
        description={tr(category.description)}
        basePath={`/categories/${category.slug}`}
        breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("ক্যাটাগরি"), href: "/categories" }, { label: category.name }]}
        scope={{ kind: "category", slug: category.slug, childSlugs }}
        query={{ ...query, category: "" }}
        showCategoryFilter={false}
        showPriceFilter
      />
    </div>
  );
}
