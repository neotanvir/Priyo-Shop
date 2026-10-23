import { PackageSearch } from "lucide-react";
import Container from "@/components/ui/Container";
import Breadcrumb, { type BreadcrumbItem } from "@/components/ui/Breadcrumb";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import ProductGrid from "@/components/storefront/ProductGrid";
import DemoNotice from "@/components/storefront/DemoNotice";
import ListingFilters from "@/components/storefront/ListingFilters";
import ListingPagination from "@/components/storefront/ListingPagination";
import { getColourOptions, queryStorefrontListing, type ListingScope } from "@/lib/storefront/listing";
import { getStorefrontCategories } from "@/lib/storefront/categories";
import type { ListingQuery } from "@/lib/storefront/listingParams";
import { getI18n } from "@/lib/i18n/server";
import { formatCount } from "@/lib/i18n/translate";

interface ListingPageProps {
  /** Bengali title (primary). */
  title: string;
  /** English title shown beneath, where useful. */
  titleEn?: string;
  description: string;
  basePath: string;
  breadcrumb: BreadcrumbItem[];
  scope: ListingScope;
  query: ListingQuery;
  showCategoryFilter?: boolean;
  showPriceFilter?: boolean;
}


/**
 * Shared server-rendered listing page (all shawls, categories, collections,
 * search). One bounded, paginated database query per request; filters and
 * sorting are a plain GET form.
 */
export default async function ListingPage({
  title,
  titleEn,
  description,
  basePath,
  breadcrumb,
  scope,
  query,
  showCategoryFilter = true,
  showPriceFilter = true,
}: ListingPageProps) {
  const { tr, locale } = await getI18n();
  const bn = (n: number) => formatCount(locale, n);
  const [result, colours, categories] = await Promise.all([
    queryStorefrontListing(query, scope),
    getColourOptions(query, scope),
    showCategoryFilter ? getStorefrontCategories() : Promise.resolve([]),
  ]);

  const first = (result.page - 1) * result.pageSize + 1;
  const last = Math.min(result.page * result.pageSize, result.total);

  return (
    <div className="py-6 sm:py-8">
      <Container className="flex flex-col gap-5">
        <Breadcrumb items={breadcrumb} />

        <header>
          <h1 lang={locale} className="text-2xl font-bold text-ink-900 sm:text-3xl">
            {title}
          </h1>
          {titleEn && <p className="text-sm text-ink-600">{titleEn}</p>}
          <p lang={locale} className="mt-1 max-w-2xl text-sm text-ink-600">
            {description}
          </p>
        </header>

        <ListingFilters
          basePath={basePath}
          query={query}
          colours={colours}
          showCategoryFilter={showCategoryFilter}
          categories={categories}
          showPriceFilter={showPriceFilter}
        />

        <p lang={locale} className="text-sm text-ink-600" aria-live="polite">
          {result.total === 0
            ? tr("কোনো পণ্য পাওয়া যায়নি")
            : tr("মোট {0}টি পণ্যের মধ্যে {1}–{2} দেখানো হচ্ছে", { 0: bn(result.total), 1: bn(first), 2: bn(last) })}
          {query.q && (
            <>
              {" "}
              {locale === "en" ? (
                <>
                  — results for &ldquo;<span className="font-semibold text-ink-900">{query.q}</span>&rdquo;
                </>
              ) : (
                <>
                  — &ldquo;<span className="font-semibold text-ink-900">{query.q}</span>&rdquo; অনুসন্ধানের ফলাফল
                </>
              )}
            </>
          )}
        </p>

        <DemoNotice products={result.products} />

        {result.products.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title={tr("কোনো পণ্য মেলেনি")}
            description={tr("ফিল্টার সরিয়ে দেখুন, অথবা সব শাল ব্রাউজ করুন।")}
            action={
              <Button href="/products" variant="outline">
                
                {tr("সব শাল দেখুন")}
              </Button>
            }
          />
        ) : (
          <ProductGrid products={result.products} eagerCount={4} />
        )}

        <ListingPagination basePath={basePath} query={query} page={result.page} totalPages={result.totalPages} />
      </Container>
    </div>
  );
}
