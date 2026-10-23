import SectionHeading from "@/components/ui/SectionHeading";
import ProductCard from "@/components/home/ProductCard";
import type { Product } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";

interface RelatedProductsProps {
  products: Product[];
}

export default async function RelatedProducts({ products }: RelatedProductsProps) {
  const { tr } = await getI18n();
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="related-products-heading">
      <SectionHeading title={tr("সম্পর্কিত পণ্য")} className="mb-6" />

      <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} showDetails className="h-full" />
          </li>
        ))}
      </ul>
    </section>
  );
}
