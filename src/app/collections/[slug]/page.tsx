import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ListingPage from "@/components/storefront/ListingPage";
import {
  COLLECTION_META,
  COLLECTION_SLUGS,
  type CollectionSlug,
} from "@/lib/storefront/constants";
import { SCOPE_NEW_ARRIVALS, SCOPE_UNDER_500, type ListingScope } from "@/lib/storefront/listing";
import { parseListingQuery, type RawSearchParams } from "@/lib/storefront/listingParams";
import { buildMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n/server";

export const revalidate = 0;

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

function resolveCollection(slug: string): { slug: CollectionSlug; scope: ListingScope } | null {
  if (slug === COLLECTION_SLUGS.UNDER_500) return { slug, scope: SCOPE_UNDER_500 };
  if (slug === COLLECTION_SLUGS.NEW_ARRIVALS) return { slug, scope: SCOPE_NEW_ARRIVALS };
  return null;
}

export async function generateMetadata({ params }: CollectionPageProps): Promise<Metadata> {
  const { tr } = await getI18n();
  const { slug } = await params;
  const collection = resolveCollection(slug);
  if (!collection) return { title: "Collection not found | Priyo Shop" };
  const meta = COLLECTION_META[collection.slug];
  return buildMetadata({
    title: tr("{0} ({1}) | প্রিয় শপ", { 0: meta.title, 1: meta.titleEn }),
    description: meta.description,
    path: `/collections/${collection.slug}`,
  });
}

export default async function CollectionPage({ params, searchParams }: CollectionPageProps) {
  const { tr, locale } = await getI18n();
  const { slug } = await params;
  const collection = resolveCollection(slug);
  if (!collection) notFound();

  const meta = COLLECTION_META[collection.slug];
  const query = parseListingQuery(await searchParams);
  // The "Under BDT 500" collection fixes the price ceiling itself.
  const isUnder = collection.slug === COLLECTION_SLUGS.UNDER_500;

  return (
    <ListingPage
      title={tr(meta.title)}
      titleEn={locale === "bn" ? meta.titleEn : undefined}
      description={tr(meta.description)}
      basePath={`/collections/${collection.slug}`}
      breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr(meta.title) }]}
      scope={collection.scope}
      query={isUnder ? { ...query, maxPrice: null } : query}
      showCategoryFilter
      showPriceFilter={!isUnder}
    />
  );
}
