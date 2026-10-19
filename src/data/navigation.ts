import type { NavLink } from "@/lib/types";
import { CATEGORY_SLUGS, COLLECTION_SLUGS } from "@/lib/storefront/constants";

/** Primary storefront navigation (desktop bar and mobile scroller). Cart and Account live in the header actions. */
export const primaryNavLinks: NavLink[] = [
  { label: "হোম", href: "/" },
  { label: "সব শাল", href: "/products" },
  { label: "কাশ্মিরি শাল", href: `/categories/${CATEGORY_SLUGS.KASHMIRI}` },
  { label: "উল/শীতের শাল", href: `/categories/${CATEGORY_SLUGS.WOOL_WINTER}` },
  { label: "৫০০ টাকার নিচে", href: `/collections/${COLLECTION_SLUGS.UNDER_500}` },
  { label: "খুঁজুন", href: "/search" },
];
