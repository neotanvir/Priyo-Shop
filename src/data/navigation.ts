import type { NavLink } from "@/lib/types";
import { CATEGORY_SLUGS, COLLECTION_SLUGS, UNDER_PRICE_LIMIT } from "@/lib/storefront/constants";
import { formatTaka } from "@/lib/format";

/** Primary storefront navigation (desktop bar and mobile scroller). Cart and Account live in the header actions. */
export const primaryNavLinks: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "All Shawls", href: "/products" },
  { label: "Kashmiri Shawls", href: `/categories/${CATEGORY_SLUGS.KASHMIRI}` },
  { label: "Wool/Winter Shawls", href: `/categories/${CATEGORY_SLUGS.WOOL_WINTER}` },
  { label: `Under ${formatTaka(UNDER_PRICE_LIMIT).replace("৳ ", "BDT ")}`, href: `/collections/${COLLECTION_SLUGS.UNDER_500}` },
  { label: "Search", href: "/search" },
];
