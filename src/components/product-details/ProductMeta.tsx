import RatingStars from "@/components/ui/RatingStars";

interface ProductMetaProps {
  name: string;
  brand: string;
  categoryLabel: string;
  rating: number;
  reviewCount: number;
  /** Sample (demo) products are clearly labelled. */
  isDemo?: boolean;
}

/**
 * Product heading block: category, title, brand, and the rating line. The
 * price block is rendered separately (by the purchase panel) so it can sit
 * between the title and the rating line in the buy-box order.
 */
export default function ProductMeta({ name, brand, categoryLabel, rating, reviewCount, isDemo = false }: ProductMetaProps) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">{categoryLabel}</p>

      <h1 className="text-2xl font-bold leading-tight text-ink-900 sm:text-3xl">{name}</h1>

      {isDemo && (
        <p className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-900">
          ডেমো নমুনা পণ্য — বিক্রির জন্য নয়
        </p>
      )}

      <p className="text-sm text-ink-600">
        ব্র্যান্ড: <span className="font-semibold text-ink-800">{brand}</span>
      </p>

      {reviewCount > 0 ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-sm text-ink-600">
          <RatingStars rating={rating} starClassName="size-4" />
          <span className="font-semibold text-ink-800">{rating}</span>
          <span>({reviewCount}টি রিভিউ)</span>
        </div>
      ) : (
        <p className="pt-1 text-sm text-ink-600">এখনো কোনো রিভিউ নেই</p>
      )}
    </div>
  );
}
