"use client";

import { ShoppingCart } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { formatCount } from "@/lib/i18n/translate";

/**
 * Header cart control. Opens the cart drawer and shows a live item-count
 * badge. The badge only renders once there are items, so server and first
 * client render match (the cart hydrates from localStorage after mount).
 */
export default function CartHeaderButton() {
  const { tr, locale } = useLocale();
  const { totals, openCart } = useCart();
  const count = totals.itemCount;

  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={tr("কার্ট খুলুন ({0}টি পণ্য)", { 0: formatCount(locale, count) })}
      className="group relative flex flex-col items-center gap-0.5 text-ink-700 transition-colors hover:text-primary-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-600 rounded-lg outline-none"
    >
      <span className="relative">
        <ShoppingCart className="size-5" aria-hidden="true" />
        {count > 0 && (
          <span
            className="absolute -right-2 -top-2 flex size-4 items-center justify-center rounded-full bg-primary-600 text-[10px] font-semibold text-white transition-transform group-hover:scale-110"
            aria-hidden="true"
          >
            {count}
          </span>
        )}
      </span>
      <span className="hidden whitespace-nowrap text-[11px] font-medium sm:inline">{tr("কার্ট")}</span>
    </button>
  );
}
