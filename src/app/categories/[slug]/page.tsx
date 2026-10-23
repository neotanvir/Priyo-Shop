import type { Metadata } from "next";
import { notFound } from "next/navigation";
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

  return (
    <ListingPage
      title={tr(category.name)}
      titleEn={locale === "bn" ? category.nameEn || undefined : undefined}
      description={tr(category.description)}
      basePath={`/categories/${category.slug}`}
      breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("ক্যাটাগরি"), href: "/categories" }, { label: category.name }]}
      scope={{ kind: "category", slug: category.slug }}
      query={{ ...query, category: "" }}
      showCategoryFilter={false}
      showPriceFilter
    />
  );
}
