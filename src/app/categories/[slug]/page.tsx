import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ListingPage from "@/components/storefront/ListingPage";
import { PRIMARY_CATEGORIES } from "@/lib/storefront/constants";
import { parseListingQuery, type RawSearchParams } from "@/lib/storefront/listingParams";
import { buildMetadata } from "@/lib/seo";

export const revalidate = 0;

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = PRIMARY_CATEGORIES.find((item) => item.slug === slug);
  if (!category) return { title: "Category not found | Priyo Shop" };
  return buildMetadata({
    title: `${category.name} (${category.nameEn}) | প্রিয় শপ`,
    description: category.description,
    path: `/categories/${category.slug}`,
  });
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const category = PRIMARY_CATEGORIES.find((item) => item.slug === slug);
  if (!category) notFound();

  const query = parseListingQuery(await searchParams);

  return (
    <ListingPage
      title={category.name}
      titleEn={category.nameEn}
      description={category.description}
      basePath={`/categories/${category.slug}`}
      breadcrumb={[{ label: "হোম", href: "/" }, { label: "ক্যাটাগরি", href: "/categories" }, { label: category.name }]}
      scope={{ kind: "category", slug: category.slug }}
      query={{ ...query, category: "" }}
      showCategoryFilter={false}
      showPriceFilter
    />
  );
}
