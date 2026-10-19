import ProductCard from "@/components/home/ProductCard";
import type { Product } from "@/lib/types";

interface ProductGridProps {
  products: Product[];
  /** Number of leading cards whose artwork is preloaded (above-the-fold LCP). */
  eagerCount?: number;
}

/** Responsive product grid: two columns on mobile, four on desktop. Server component. */
export default function ProductGrid({ products, eagerCount = 0 }: ProductGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {products.map((product, index) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} priority={index < eagerCount} />
        </li>
      ))}
    </ul>
  );
}
