import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import Button from "@/components/ui/Button";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "About Us | Priyo Shop",
  description: "Priyo Shop is a Bangladeshi online shop for affordable shawls for men and women.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="pb-16">
      <PageHeader
        title="About Priyo Shop"
        description="An online shop for affordable shawls in Bangladesh."
        breadcrumb={[{ label: "Home", href: "/" }, { label: "About Us" }]}
      />

      <Container className="mt-10">
        <div className="flex max-w-3xl flex-col gap-4 text-sm leading-relaxed text-ink-600">
          <p>
            Priyo Shop sells shawls for men and women at affordable prices, with a dedicated collection of shawls
            priced below BDT 500. You can order as a guest or create an account to track your orders, and pay with
            cash on delivery at checkout.
          </p>
          <p>
            Our shawls are organised into Kashmiri shawls and wool &amp; winter shawls. Each product page shows the
            price, available options and stock so you can decide before you order.
          </p>
          <div className="pt-2">
            <Button href="/products">Browse all shawls</Button>
          </div>
        </div>
      </Container>
    </div>
  );
}
