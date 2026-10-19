import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import CartView from "@/components/cart/CartView";
import { getNewArrivalProducts, getUnderPriceProducts } from "@/lib/storefront/listing";
import { buildMetadata } from "@/lib/seo";

export const revalidate = 0;

export const metadata: Metadata = {
  ...buildMetadata({
    title: "Shopping Cart | Priyo Shop",
    description: "Review the shawls in your cart before you order.",
    path: "/cart",
  }),
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  // Bounded recommendation rail: a handful of affordable shawls, never the catalogue.
  const [underPrice, newArrivals] = await Promise.all([getUnderPriceProducts(4), getNewArrivalProducts(4)]);
  const recommendations = (underPrice.length > 0 ? underPrice : newArrivals).slice(0, 4);

  return (
    <div className="py-8 sm:py-10">
      <Container className="flex flex-col gap-6">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Cart" }]} />

        <div>
          <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">Shopping Cart</h1>
          <p className="mt-2 text-sm text-ink-600">Review your items before you order.</p>
        </div>

        <CartView recommendations={recommendations} />
      </Container>
    </div>
  );
}
