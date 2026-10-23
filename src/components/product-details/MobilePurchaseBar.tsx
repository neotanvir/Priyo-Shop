"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, ShoppingBag, Heart } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useWishlist } from "@/components/wishlist/WishlistProvider";
import { formatTaka } from "@/lib/format";
import { MIN_QUANTITY } from "@/lib/productDetail";
import { getSelectedQuantity, getSelectedVariant, subscribeSelectedQuantity } from "@/components/product-details/PurchasePanel";
import type { Product } from "@/lib/types";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface MobilePurchaseBarProps {
  product: Product;
}

/**
 * Sticky bottom purchase bar for mobile product pages. Shows the price and two
 * large, thumb-friendly actions (Add to Cart / Buy Now) plus the wishlist
 * toggle, fixed to the viewport bottom on small screens only. Hidden on
 * `sm:` and up, where the standard desktop actions in the purchase panel
 * remain the primary CTA. Reuses the shared cart + wishlist providers.
 *
 * Layout is tuned to never overflow on narrow screens (375–430px): the price
 * truncates, buttons are flex-1 with min-w-0, and the wishlist uses a compact
 * icon-only affordance.
 */
export default function MobilePurchaseBar({ product }: MobilePurchaseBarProps) {
  const { tr } = useLocale();
  const router = useRouter();
  const { addItem, openCart } = useCart();
  const { isWishlisted, toggle } = useWishlist();
  const wishlisted = isWishlisted(product.id);
  const [busy, setBusy] = useState(false);

  // Mirrors the quantity selected in the desktop/shared PurchasePanel (see
  // its module-level store) instead of always buying MIN_QUANTITY.
  const [quantity, setQuantity] = useState(() => getSelectedQuantity(product.id, MIN_QUANTITY));
  useEffect(() => {
    setQuantity(getSelectedQuantity(product.id, MIN_QUANTITY));
    return subscribeSelectedQuantity(product.id, setQuantity);
  }, [product.id]);

  function handleAddToCart() {
    addItem(product, quantity, getSelectedVariant(product.id));
    openCart();
  }

  function handleBuyNow() {
    setBusy(true);
    addItem(product, quantity, getSelectedVariant(product.id));
    router.push("/checkout");
  }

  return (
    <div
      // Sits directly above the fixed mobile bottom navigation (3.5rem + safe area) so the two
      // bars never overlap; both are visible below `sm`, the nav alone up to `lg`.
      className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-gray-100 bg-white/95 px-3 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur sm:hidden"
      role="region"
      aria-label={tr("কেনার অপশন")}
    >
      <div className="flex items-center gap-2">
        {/* Price — compact, truncates if needed */}
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-base font-extrabold leading-tight text-ink-900">
            {formatTaka(product.price)}
          </span>
        </div>

        {/* Wishlist (icon-only, compact) */}
        <button
          type="button"
          onClick={() => toggle(product)}
          aria-pressed={wishlisted}
          aria-label={wishlisted ? tr("পছন্দের তালিকা থেকে সরান") : tr("পছন্দের তালিকায় যোগ করুন")}
          className="flex size-12 shrink-0 items-center justify-center rounded-full border border-gray-200 text-ink-500 transition hover:text-accent-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          <Heart
            className={`size-5 ${wishlisted ? "fill-current text-accent-500" : ""}`}
            aria-hidden="true"
          />
        </button>

        {/* Add to Cart — flexes, never overflows */}
        <button
          type="button"
          disabled={!product.inStock || busy}
          onClick={handleAddToCart}
          className="flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-primary-600 px-2 text-sm font-bold text-primary-600 transition-colors hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:pointer-events-none disabled:opacity-50"
        >
          <ShoppingCart className="size-5 shrink-0" aria-hidden="true" />
          <span className="truncate">{tr("কার্ট")}</span>
        </button>

        {/* Buy Now — wider than Cart so the longer Bengali label is not truncated on narrow phones */}
        <button
          type="button"
          disabled={!product.inStock || busy}
          onClick={handleBuyNow}
          className="flex h-12 min-w-0 flex-[1.5] items-center justify-center gap-1.5 rounded-full bg-primary-600 px-2 text-sm font-bold text-white transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:pointer-events-none disabled:opacity-50"
        >
          <ShoppingBag className="hidden size-5 shrink-0 min-[360px]:block" aria-hidden="true" />
          <span className="truncate">{tr("এখনই কিনুন")}</span>
        </button>
      </div>
    </div>
  );
}
