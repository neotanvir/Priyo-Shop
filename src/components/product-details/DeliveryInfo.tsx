import { CheckCircle2, Truck, Wallet, Zap, AlertTriangle, MapPin } from "lucide-react";
import { formatTaka } from "@/lib/format";
import { DEFAULT_DELIVERY_CONFIG, type DeliveryCharges } from "@/lib/delivery";
import type { DeliveryInfo as DeliveryInfoContent } from "@/lib/productDetail";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface DeliveryInfoProps {
  delivery: DeliveryInfoContent;
  inStock: boolean;
  stock: number;
  deliveryCharges?: DeliveryCharges;
}

/**
 * Delivery & fulfilment messaging for the buy box, driven by the configurable
 * `DeliveryConfig`. Shows Inside Dhaka and Outside Dhaka charges + ETAs, and
 * same-day delivery only when eligible (configurable). Replaces the old
 * single-estimate "Nationwide Express Delivery" line.
 */
export default function DeliveryInfo({ delivery, inStock, stock, deliveryCharges }: DeliveryInfoProps) {
  const { tr } = useLocale();
  const insideCharge = deliveryCharges?.insideDhaka ?? DEFAULT_DELIVERY_CONFIG.insideDhaka.charge;
  const outsideCharge = deliveryCharges?.outsideDhaka ?? DEFAULT_DELIVERY_CONFIG.outsideDhaka.charge;
  const sameDayAvailable = deliveryCharges?.sameDayAvailable ?? DEFAULT_DELIVERY_CONFIG.sameDayAvailable;
  const sameDayEta = deliveryCharges?.sameDayEta ?? DEFAULT_DELIVERY_CONFIG.sameDayEta;
  const lowStock = inStock && stock <= delivery.lowStockThreshold;

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-gray-100 bg-gray-50/60 p-4 text-sm">
      <p
        className={`flex items-center gap-2 font-semibold ${
          inStock ? "text-success-600" : "text-ink-400"
        }`}
      >
        <CheckCircle2 className="size-4" aria-hidden="true" />
        {inStock ? tr("স্টকে আছে") : tr("স্টকে নেই")}
      </p>

      {/* Inside Dhaka */}
      <div className="flex items-center justify-between gap-2 text-ink-600">
        <span className="flex items-center gap-2">
          <MapPin className="size-4 shrink-0 text-primary-600" aria-hidden="true" />
          
          {tr("ঢাকার ভিতরে")}
        </span>
        <span className="flex items-center gap-1.5 text-right">
          <span className="font-semibold text-ink-800">{formatTaka(insideCharge)}</span>
          {DEFAULT_DELIVERY_CONFIG.insideDhaka.eta && (
            <span className="text-xs text-ink-400">· {DEFAULT_DELIVERY_CONFIG.insideDhaka.eta}</span>
          )}
        </span>
      </div>

      {/* Same-day (only when eligible & enabled in admin settings) */}
      {sameDayAvailable && sameDayEta && (
        <div className="flex items-center justify-between gap-2 text-ink-600">
          <span className="flex items-center gap-2">
            <Zap className="size-4 shrink-0 text-primary-600" aria-hidden="true" />
            
            {tr("একই দিনে (ঢাকা)")}
          </span>
          <span className="text-right text-xs text-ink-500">{sameDayEta}</span>
        </div>
      )}

      {/* Outside Dhaka */}
      <div className="flex items-center justify-between gap-2 text-ink-600">
        <span className="flex items-center gap-2">
          <Truck className="size-4 shrink-0 text-primary-600" aria-hidden="true" />
          
          {tr("ঢাকার বাইরে")}
        </span>
        <span className="flex items-center gap-1.5 text-right">
          <span className="font-semibold text-ink-800">{formatTaka(outsideCharge)}</span>
          {DEFAULT_DELIVERY_CONFIG.outsideDhaka.eta && (
            <span className="text-xs text-ink-400">· {DEFAULT_DELIVERY_CONFIG.outsideDhaka.eta}</span>
          )}
        </span>
      </div>

      {delivery.cashOnDelivery && (
        <p className="flex items-center gap-2 text-ink-600">
          <Wallet className="size-4 shrink-0 text-primary-600" aria-hidden="true" />
          
          {tr("ক্যাশ অন ডেলিভারি পাওয়া যাবে")}
        </p>
      )}

      {lowStock && (
        <p className="flex items-center gap-2 font-semibold text-accent-500">
          <AlertTriangle className="size-4" aria-hidden="true" />
           {tr("মাত্র {0}টি অবশিষ্ট আছে", { 0: stock })} </p>
      )}
    </div>
  );
}
