import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { listingHref, type ListingQuery } from "@/lib/storefront/listingParams";
import { getI18n } from "@/lib/i18n/server";
import { formatCount } from "@/lib/i18n/translate";

interface ListingPaginationProps {
  basePath: string;
  query: ListingQuery;
  page: number;
  totalPages: number;
}

/** Compact page window with ellipses for long ranges. */
function pageWindow(page: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [...new Set([1, total, page, page - 1, page + 1])]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  let previous = 0;
  for (const p of pages) {
    if (p - previous > 1) result.push("ellipsis");
    result.push(p);
    previous = p;
  }
  return result;
}

const linkClass =
  "flex h-10 items-center gap-1 rounded-lg border border-gray-200 px-3 text-sm font-semibold text-ink-800 transition-colors hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600";
const disabledClass =
  "flex h-10 items-center gap-1 rounded-lg border border-gray-100 px-3 text-sm font-semibold text-ink-400";

/** Server-rendered, link-based pagination — plain anchors, no client JavaScript. */
export default async function ListingPagination({ basePath, query, page, totalPages }: ListingPaginationProps) {
  const { tr, locale } = await getI18n();
  if (totalPages <= 1) return null;
  const hrefFor = (target: number) => listingHref(basePath, { ...query, page: target });

  return (
    <nav aria-label={tr("পৃষ্ঠা")} className="flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className={linkClass}>
          <ChevronLeft className="size-4" aria-hidden="true" />
          
          {tr("আগের")}
        </Link>
      ) : (
        <span className={disabledClass} aria-disabled="true">
          <ChevronLeft className="size-4" aria-hidden="true" />
          
          {tr("আগের")}
        </span>
      )}

      <ul className="flex items-center gap-1">
        {pageWindow(page, totalPages).map((item, index) =>
          item === "ellipsis" ? (
            <li key={`ellipsis-${index}`} className="px-1 text-sm text-ink-400" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={hrefFor(item)}
                aria-current={item === page ? "page" : undefined}
                aria-label={tr("পৃষ্ঠা {0}", { 0: formatCount(locale, item) })}
                className={`flex size-10 items-center justify-center rounded-lg text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${
                  item === page ? "bg-primary-600 text-white" : "text-ink-800 hover:bg-gray-50"
                }`}
              >
                {formatCount(locale, item)}
              </Link>
            </li>
          ),
        )}
      </ul>

      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} rel="next" className={linkClass}>
          
          {tr("পরের")}
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={disabledClass} aria-disabled="true">
          
          {tr("পরের")}
          <ChevronRight className="size-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
