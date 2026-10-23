"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import Button from "@/components/ui/Button";
import ProductCard from "@/components/home/ProductCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Skeleton from "@/components/ui/Skeleton";
import CartLineItem from "@/components/cart/CartLineItem";
import CartSummary from "@/components/cart/CartSummary";
import EmptyCart from "@/components/cart/EmptyCart";
import { useCart } from "@/components/cart/CartProvider";
import type { Product } from "@/lib/types";
import { useToast } from "@/components/ui/ToastProvider";
import {
  validateCartInventoryAction,
  type CartInventoryIssue,
} from "@/app/actions/storefront/checkoutActions";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { formatCount } from "@/lib/i18n/translate";

const RECOMMENDATION_LIMIT = 4;

interface CartViewProps {
  recommendations?: Product[];
}

export default function CartView({ recommendations = [] }: CartViewProps) {
  const { tr, locale } = useLocale();
  const { items, totals, isEmpty, hydrated, updateQuantity, removeItem, clear } = useCart();
  const { success } = useToast();
  const [issues, setIssues] = useState<CartInventoryIssue[]>([]);

  useEffect(() => {
    if (items.length === 0) {
      setIssues([]);
      return;
    }
    let isMounted = true;
    validateCartInventoryAction(
      items.map((i) => ({ productId: i.product.id, variantId: i.product.variantId ?? null, quantity: i.quantity }))
    )
      .then((res) => {
        if (isMounted && res.success) {
          setIssues(res.issues);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [items]);

  const inCartIds = new Set(items.map((item) => item.product.id));
  const filteredRecs = recommendations
    .filter((product) => !inCartIds.has(product.id))
    .slice(0, RECOMMENDATION_LIMIT);

  const hasStockIssues = issues.length > 0;

  return (
    <div className="flex flex-col gap-12">
      {!hydrated ? (
        // The persisted cart loads after mount; show a placeholder instead of flashing
        // "your cart is empty" for a cart that is about to appear (D7).
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]" aria-busy="true">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
      ) : isEmpty ? (
        <EmptyCart />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-ink-500">
                 {tr("আপনার কার্টে {0}টি পণ্য আছে", { 0: formatCount(locale, totals.lineCount) })} </p>
              <button
                type="button"
                onClick={() => {
                  clear();
                  success(tr("কার্ট খালি করা হয়েছে"));
                }}
                className="text-xs font-semibold text-ink-500 hover:text-accent-500"
              >
                
                {tr("কার্ট খালি করুন")}
              </button>
            </div>

            {hasStockIssues && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
                <div className="flex items-center gap-2 font-bold text-amber-950">
                  <AlertTriangle className="size-5 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>{tr("স্টকের তথ্য পরিবর্তিত হয়েছে")}</span>
                </div>
                <ul className="mt-2 flex flex-col gap-1 text-amber-850">
                  {issues.map((issue) => (
                    <li key={issue.productId || issue.productName}>
                      • {issue.message}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs font-medium text-amber-800">
                  
                  {tr("অর্ডার করার আগে অনুগ্রহ করে পরিমাণ ঠিক করুন অথবা অনুপলব্ধ পণ্য সরিয়ে ফেলুন।")}
                </p>
              </div>
            )}

            <ul className="flex flex-col divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white">
              {items.map((item) => (
                <li key={item.product.id + (item.product.variantId ? `::${item.product.variantId}` : "")} className="p-4 sm:p-5">
                  <CartLineItem
                    item={item}
                    onQuantityChange={(quantity) =>
                      updateQuantity(item.product.id, quantity, item.product.variantId)
                    }
                    onRemove={() => {
                      removeItem(item.product.id, item.product.variantId);
                      success(tr("কার্ট থেকে \"{0}\" সরানো হয়েছে", { 0: item.product.name }));
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>

          <aside className="lg:sticky lg:top-6 lg:h-fit">
            <div className="flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-5">
              <CartSummary totals={totals} />

              <Button
                type="button"
                size="lg"
                href={hasStockIssues ? undefined : "/checkout"}
                disabled={hasStockIssues}
                className="w-full"
              >
                {hasStockIssues ? tr("কার্ট হালনাগাদ করুন") : tr("অর্ডার সম্পন্ন করতে এগিয়ে যান")}
              </Button>

              <Link
                href="/products"
                className="text-center text-sm font-semibold text-primary-600 hover:text-primary-700"
              >
                
                {tr("কেনাকাটা চালিয়ে যান")}
              </Link>
            </div>
          </aside>
        </div>
      )}

      {filteredRecs.length > 0 && (
        <section aria-labelledby="cart-recommendations-heading">
          <SectionHeading title={tr("আপনার পছন্দ হতে পারে")} className="mb-6" />
          <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {filteredRecs.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} showDetails className="h-full" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

