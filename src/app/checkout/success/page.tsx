import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import OrderSuccess from "@/components/checkout/OrderSuccess";

export const metadata: Metadata = {
  title: "Order Confirmed | Priyo Shop",
  description: "Your Priyo Shop order has been placed.",
};

export default function CheckoutSuccessPage() {
  return (
    <div className="py-10 sm:py-14">
      <Container>
        <OrderSuccess />
      </Container>
    </div>
  );
}
