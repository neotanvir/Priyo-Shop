import { formatTaka } from "@/lib/format";

interface ProductPriceBlockProps {
  price: number;
  originalPrice: number;
}

/** Price block: current price (bold) and the old price (struck-through, muted) when discounted. */
export default function ProductPriceBlock({ price, originalPrice }: ProductPriceBlockProps) {
  const hasDiscount = originalPrice > price;
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-base font-extrabold text-ink-900">{formatTaka(price)}</span>
      {hasDiscount && (
        <span className="text-xs text-ink-400 line-through">{formatTaka(originalPrice)}</span>
      )}
    </div>
  );
}
