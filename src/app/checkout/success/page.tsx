import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import OrderSuccess from "@/components/checkout/OrderSuccess";

export const metadata: Metadata = {
  title: "অর্ডার নিশ্চিত হয়েছে | প্রিয় শপ (Priyo Shop)",
  description: "আপনার প্রিয় শপ অর্ডার গ্রহণ করা হয়েছে।",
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
