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
import type { ListingQuery } from "@/lib/storefront/listingParams";

interface ListingPageProps {
  title: string;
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
  description,
  basePath,
  breadcrumb,
  scope,
  query,
  showCategoryFilter = true,
  showPriceFilter = true,
}: ListingPageProps) {
  const [result, colours] = await Promise.all([
    queryStorefrontListing(query, scope),
    getColourOptions(query, scope),
  ]);

  return (
    <div className="py-6 sm:py-8">
      <Container className="flex flex-col gap-5">
        <Breadcrumb items={breadcrumb} />

        <header>
          <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-600">{description}</p>
        </header>

        <ListingFilters
          basePath={basePath}
          query={query}
          colours={colours}
          showCategoryFilter={showCategoryFilter}
          showPriceFilter={showPriceFilter}
        />

        <p className="text-sm text-ink-600" aria-live="polite">
          {result.total === 0
            ? "No products found"
            : `Showing ${(result.page - 1) * result.pageSize + 1}–${Math.min(result.page * result.pageSize, result.total)} of ${result.total} ${result.total === 1 ? "product" : "products"}`}
          {query.q && (
            <>
              {" "}
              for &ldquo;<span className="font-semibold text-ink-900">{query.q}</span>&rdquo;
            </>
          )}
        </p>

        <DemoNotice products={result.products} />

        {result.products.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="No products match"
            description="Try removing a filter, or browse all shawls."
            action={
              <Button href="/products" variant="outline">
                Browse all shawls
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
