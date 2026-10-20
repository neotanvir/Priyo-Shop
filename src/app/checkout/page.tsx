import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import CheckoutClient from "@/components/checkout/CheckoutClient";
import { getDeliveryCharges } from "@/lib/delivery/settings";

export const metadata: Metadata = {
  title: "চেকআউট | প্রিয় শপ (Priyo Shop)",
  description: "আপনার অর্ডার সম্পন্ন করুন — যোগাযোগ, ঠিকানা, ডেলিভারি ও পেমেন্ট।",
};

export default async function CheckoutPage() {
  const deliveryCharges = await getDeliveryCharges();

  return (
    <div className="py-8 sm:py-10">
      <Container className="flex flex-col gap-6">
        <Breadcrumb
          items={[
            { label: "হোম", href: "/" },
            { label: "কার্ট", href: "/cart" },
            { label: "চেকআউট" },
          ]}
        />

        <div>
          <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">চেকআউট</h1>
          <p className="mt-2 text-sm text-ink-500">
            আপনার তথ্য দিন এবং অর্ডার করার আগে সবকিছু দেখে নিন।
          </p>
        </div>

        <CheckoutClient deliveryCharges={deliveryCharges} />
      </Container>
    </div>
  );
}
