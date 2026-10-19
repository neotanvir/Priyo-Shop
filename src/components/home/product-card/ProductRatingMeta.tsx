import RatingStars from "@/components/ui/RatingStars";

interface ProductRatingMetaProps {
  rating: number;
  reviewCount: number;
  className?: string;
}

/**
 * Compact rating line for the product card. Renders nothing for a product
 * with no published reviews, so an unreviewed product never advertises a
 * rating it has not earned.
 */
export default function ProductRatingMeta({ rating, reviewCount, className = "" }: ProductRatingMetaProps) {
  if (reviewCount <= 0) return null;
  return (
    <div className={`flex items-center gap-1.5 text-xs text-ink-500 ${className}`}>
      <RatingStars rating={rating} starClassName="size-3.5" />
      <span className="font-medium text-ink-700">{rating.toFixed(1)}</span>
      <span className="text-ink-400">({reviewCount})</span>
    </div>
  );
}
