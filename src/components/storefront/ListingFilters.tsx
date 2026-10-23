import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import {
  PRICE_FILTER_OPTIONS,
  SORT_OPTIONS,
} from "@/lib/storefront/constants";
import type { ListingQuery } from "@/lib/storefront/listingParams";
import { getI18n } from "@/lib/i18n/server";
import { formatCount } from "@/lib/i18n/translate";

interface ListingFiltersProps {
  /** Form action path (the current listing route). */
  basePath: string;
  query: ListingQuery;
  /** Distinct colours available in the current scope; the colour filter is hidden when empty. */
  colours: string[];
  /** Hide the category filter on category pages (it is already fixed). */
  showCategoryFilter: boolean;
  /** Categories offered by the category filter (every category the admin added). */
  categories: Array<{ slug: string; name: string }>;
  /** Hide the price filter on the "Under BDT 500" collection. */
  showPriceFilter: boolean;
}

const fieldClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-ink-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600";
const labelClass = "mb-1 block text-xs font-semibold text-ink-600";

/**
 * Server-rendered filter + sort form. A plain GET form — submitting it
 * navigates to the same route with query-string state, so filtering works
 * without client JavaScript. It collapses into a <details> panel.
 */
export default async function ListingFilters({
  basePath,
  query,
  colours,
  showCategoryFilter,
  categories,
  showPriceFilter,
}: ListingFiltersProps) {
  const { tr, locale } = await getI18n();
  const activeCount =
    (query.category && showCategoryFilter ? 1 : 0) +
    (query.maxPrice != null && showPriceFilter ? 1 : 0) +
    (query.colour ? 1 : 0) +
    (query.inStockOnly ? 1 : 0);

  return (
    <details lang={locale} className="group rounded-2xl border border-gray-100 bg-white" open={activeCount > 0}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600">
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-primary-600" aria-hidden="true" />
          {tr("ফিল্টার ও সাজান")}
          {activeCount > 0 && (
            <span className="rounded-full bg-primary-600 px-2 py-0.5 text-[11px] font-bold text-on-primary">
              {formatCount(locale, activeCount)}
            </span>
          )}
        </span>
      </summary>

      <form method="get" action={basePath} className="grid gap-4 border-t border-gray-100 p-4 sm:grid-cols-2 lg:grid-cols-6">
        {query.q && <input type="hidden" name="q" value={query.q} />}

        {showCategoryFilter && (
          <div>
            <label htmlFor="filter-category" className={labelClass}>
              
              {tr("ক্যাটাগরি")}
            </label>
            <select id="filter-category" name="category" defaultValue={query.category} className={fieldClass}>
              <option value="">{tr("সব শাল")}</option>
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {tr(category.name)}
                </option>
              ))}
            </select>
          </div>
        )}

        {showPriceFilter && (
          <div>
            <label htmlFor="filter-price" className={labelClass}>
              
              {tr("দাম")}
            </label>
            <select
              id="filter-price"
              name="price"
              defaultValue={query.maxPrice != null ? String(query.maxPrice) : ""}
              className={fieldClass}
            >
              <option value="">{tr("যেকোনো দাম")}</option>
              {PRICE_FILTER_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {tr(option.label)}
                </option>
              ))}
            </select>
          </div>
        )}

        {colours.length > 0 && (
          <div>
            <label htmlFor="filter-colour" className={labelClass}>
              
              {tr("রং")}
            </label>
            <select id="filter-colour" name="colour" defaultValue={query.colour} className={fieldClass}>
              <option value="">{tr("যেকোনো রং")}</option>
              {colours.map((colour) => (
                <option key={colour} value={colour}>
                  {colour}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="filter-stock" className={labelClass}>
            
            {tr("স্টক")}
          </label>
          <select id="filter-stock" name="stock" defaultValue={query.inStockOnly ? "in" : ""} className={fieldClass}>
            <option value="">{tr("সব")}</option>
            <option value="in">{tr("শুধু স্টকে আছে")}</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-sort" className={labelClass}>
            
            {tr("সাজান")}
          </label>
          <select id="filter-sort" name="sort" defaultValue={query.sort} className={fieldClass}>
            {SORT_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {tr(option.label)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="h-10 flex-1 rounded-lg bg-primary-600 px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            
            {tr("প্রয়োগ করুন")}
          </button>
          {(activeCount > 0 || query.sort !== "newest") && (
            <Link
              href={query.q ? `${basePath}?q=${encodeURIComponent(query.q)}` : basePath}
              className="flex h-10 items-center rounded-lg border border-gray-200 px-3 text-sm font-semibold text-ink-800 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              
              {tr("রিসেট")}
            </Link>
          )}
        </div>
      </form>
    </details>
  );
}
