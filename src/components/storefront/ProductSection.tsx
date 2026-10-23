import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Container from "@/components/ui/Container";
import ProductGrid from "@/components/storefront/ProductGrid";
import DemoNotice from "@/components/storefront/DemoNotice";
import type { Product } from "@/lib/types";
import { getI18n } from "@/lib/i18n/server";

interface ProductSectionProps {
  id: string;
  title: string;
  subtitle?: string;
  viewAllHref: string;
  viewAllLabel?: string;
  products: Product[];
  eagerCount?: number;
}

/** Titled homepage product grid with a "view all" link. Renders nothing when there are no products. */
export default async function ProductSection({
  id,
  title,
  subtitle,
  viewAllHref,
  viewAllLabel = "সব দেখুন",
  products,
  eagerCount = 0,
}: ProductSectionProps) {
  const { tr, locale } = await getI18n();
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={id} className="py-6 sm:py-8">
      <Container className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id={id} lang={locale} className="text-xl font-bold text-ink-900 sm:text-2xl">
              {title}
            </h2>
            {subtitle && (
              <p lang={locale} className="mt-1 text-sm text-ink-600">
                {subtitle}
              </p>
            )}
          </div>
          <Link
            href={viewAllHref}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            {tr(viewAllLabel)}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <DemoNotice products={products} />
        <ProductGrid products={products} eagerCount={eagerCount} />
      </Container>
    </section>
  );
}
