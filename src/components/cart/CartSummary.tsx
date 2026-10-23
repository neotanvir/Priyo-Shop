import { formatTaka } from "@/lib/format";
import { formatCount } from "@/lib/i18n/translate";
import type { CartTotals } from "@/lib/cart";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface CartSummaryProps {
  totals: CartTotals;
  className?: string;
}

/**
 * Money breakdown for the cart (drawer and page). Presentation only — it just
 * renders the already-computed `CartTotals`. Shipping/tax are intentionally
 * absent until checkout exists; `total` currently equals the subtotal.
 */
export default function CartSummary({ totals, className = "" }: CartSummaryProps) {
  const { tr, locale } = useLocale();
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <h2 className="text-base font-bold text-ink-900">{tr("অর্ডারের সারসংক্ষেপ")}</h2>

      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-ink-500">
             {tr("সাবটোটাল ({0}টি পণ্য)", { 0: formatCount(locale, totals.itemCount) })} </dt>
          <dd className="font-semibold text-ink-900">{formatTaka(totals.subtotal)}</dd>
        </div>

        {totals.savings > 0 && (
          <div className="flex items-center justify-between">
            <dt className="text-ink-500">{tr("আপনার সাশ্রয়")}</dt>
            <dd className="font-semibold text-accent-500">
              −{formatTaka(totals.savings)}
            </dd>
          </div>
        )}

      </dl>

      <div className="flex items-center justify-between border-t border-gray-100 pt-3">
        <span className="text-sm font-semibold text-ink-800">{tr("সর্বমোট")}</span>
        <span className="text-lg font-bold text-ink-900">{formatTaka(totals.subtotal)}</span>
      </div>
    </div>
  );
}
