import type { Metadata } from "next";
import { Search } from "lucide-react";
import Container from "@/components/ui/Container";
import ListingPage from "@/components/storefront/ListingPage";
import { parseListingQuery, type RawSearchParams } from "@/lib/storefront/listingParams";
import { buildMetadata } from "@/lib/seo";
import { getI18n } from "@/lib/i18n/server";

export const revalidate = 0;

export const metadata: Metadata = {
  ...buildMetadata({
    title: "খুঁজুন | প্রিয় শপ (Priyo Shop)",
    description: "শাল খুঁজুন।",
    path: "/search",
  }),
  // Search result pages should not be indexed.
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const { tr, locale } = await getI18n();
  const query = parseListingQuery(await searchParams);

  if (!query.q) {
    return (
      <div className="py-8">
        <Container className="flex max-w-xl flex-col gap-4">
          <h1 lang={locale} className="text-2xl font-bold text-ink-900 sm:text-3xl">
            
            {tr("শাল খুঁজুন")}
          </h1>
          <form action="/search" method="get" role="search" className="flex gap-2">
            <label htmlFor="search-page-q" className="sr-only">
              
              {tr("শাল খুঁজুন")}
            </label>
            <input
              id="search-page-q"
              name="q"
              type="search"
              placeholder={tr("শাল খুঁজুন")}
              maxLength={60}
              className="h-12 min-w-0 flex-1 rounded-full border border-gray-200 px-4 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            />
            <button
              type="submit"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-primary-600 px-5 text-sm font-semibold text-on-primary hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              <Search className="size-4" aria-hidden="true" />
              
              {tr("খুঁজুন")}
            </button>
          </form>
        </Container>
      </div>
    );
  }

  return (
    <ListingPage
      title={tr("অনুসন্ধানের ফলাফল")}
      description={tr("আপনার অনুসন্ধানের সাথে মেলে এমন শাল।")}
      basePath="/search"
      breadcrumb={[{ label: tr("হোম"), href: "/" }, { label: tr("খুঁজুন") }]}
      scope={{ kind: "all" }}
      query={query}
      showCategoryFilter
      showPriceFilter
    />
  );
}
