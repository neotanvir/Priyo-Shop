import { X } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import QuantitySelector from "@/components/ui/QuantitySelector";
import { formatTaka } from "@/lib/format";
import { CART_MAX_QUANTITY, CART_MIN_QUANTITY } from "@/lib/cart";
import type { CartItem } from "@/lib/cart";
import type { OrderSummaryTotals } from "@/lib/checkout";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface OrderSummaryProps {
  items: CartItem[];
  totals: OrderSummaryTotals;
  deliveryLabel: string;
  /** When provided, each line item gets a remove control (checkout only — omit on read-only summaries like the order-success page). Addressed by product+variant so variant lines are independent. */
  onRemove?: (productId: string, variantId?: string) => void;
  /** When provided, each line item gets a [-] qty [+] stepper (checkout only — omit on read-only summaries like the order-success page). Addressed by product+variant. */
  onQuantityChange?: (productId: string, quantity: number, variantId?: string) => void;
}

export default function OrderSummary({ items, totals, deliveryLabel, onRemove, onQuantityChange }: OrderSummaryProps) {
  const { tr } = useLocale();
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-base font-bold text-ink-900">{tr("অর্ডারের সারসংক্ষেপ")}</h2>

      <ul className="flex flex-col gap-4">
        {items.map(({ product, quantity }) => (
          <li key={product.id + (product.variantId ? `::${product.variantId}` : "")} className="flex flex-col gap-2">
            <div className="flex items-start gap-3">
              <ProductImage
                src={product.image}
                alt={product.name}
                className="size-12 shrink-0 rounded-lg border border-gray-100"
                sizes="48px"
              />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-medium text-ink-900">{product.name}</p>
                <p className="text-xs text-ink-400">
                  {product.brand}
                  {product.variantLabel ? ` · ${product.variantLabel}` : ""}
                </p>
              </div>
              {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(product.id, product.variantId)}
                  aria-label={tr("অর্ডার থেকে {0} সরান", { 0: product.name })}
                  className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-red-50 hover:text-accent-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 pl-[60px]">
              {onQuantityChange ? (
                <QuantitySelector
                  quantity={quantity}
                  onChange={(next) => onQuantityChange(product.id, next, product.variantId)}
                  min={CART_MIN_QUANTITY}
                  max={CART_MAX_QUANTITY}
                  showLabel={false}
                />
              ) : (
                <span className="text-xs text-ink-500">{tr("পরিমাণ: {0}", { 0: quantity })}</span>
              )}
              <span className="text-right text-sm font-semibold text-ink-900">
                {formatTaka(product.price)} × {quantity} = {formatTaka(product.price * quantity)}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <dl className="flex flex-col gap-2 border-t border-gray-100 pt-4 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-ink-500">{tr("সাবটোটাল")}</dt>
          <dd className="font-semibold text-ink-900">{formatTaka(totals.subtotal)}</dd>
        </div>

        <div className="flex items-center justify-between">
          <dt className="text-ink-500">{tr("ডেলিভারি ({0})", { 0: tr(deliveryLabel) })}</dt>
          <dd className="font-semibold text-ink-900">{formatTaka(totals.deliveryFee)}</dd>
        </div>

        {totals.discount > 0 && (
          <div className="flex items-center justify-between">
            <dt className="text-ink-500">{tr("ছাড়")}</dt>
            <dd className="font-semibold text-accent-500">−{formatTaka(totals.discount)}</dd>
          </div>
        )}

      </dl>

      <div className="flex items-center justify-between border-t border-gray-100 pt-4">
        <span className="text-sm font-semibold text-ink-800">{tr("সর্বমোট")}</span>
        <span className="text-lg font-bold text-ink-900">{formatTaka(totals.total)}</span>
      </div>
    </div>
  );
}
