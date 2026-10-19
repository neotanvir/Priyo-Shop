import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Terms & Conditions | Priyo Shop",
  description: "The terms and conditions for using the Priyo Shop website and placing orders.",
  path: "/terms",
});

const sections = [
  {
    heading: "1. Acceptance of terms",
    body: "By using the Priyo Shop website or placing an order, you agree to these Terms & Conditions. If you do not agree, please do not use the website.",
  },
  {
    heading: "2. Products and prices",
    body: "Prices are shown in Bangladeshi Taka (BDT). Product details, prices and availability can change, and the price shown when you place your order is the price that applies to that order.",
  },
  {
    heading: "3. Orders and payment",
    body: "An order is placed when you complete checkout. Payment options are shown at checkout; cash on delivery means you pay when the order arrives. We may contact you to confirm an order and may cancel an order we cannot fulfil.",
  },
  {
    heading: "4. Delivery",
    body: "Delivery charges and estimated times are described on the Delivery Information page, and the charge for your address is shown at checkout before you confirm.",
  },
  {
    heading: "5. Returns",
    body: "If there is a problem with your order, see the Returns & Refunds page for how to contact us.",
  },
  {
    heading: "6. Your account",
    body: "You are responsible for the accuracy of the information you provide and for activity under your account. Please keep your password private.",
  },
  {
    heading: "7. Changes to these terms",
    body: "We may update these terms from time to time. Continued use of the website after changes take effect means you accept the updated terms.",
  },
];

export default function TermsPage() {
  return (
    <div className="pb-16">
      <PageHeader
        title="Terms & Conditions"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Terms & Conditions" }]}
      />

      <Container className="mt-10">
        <div className="flex max-w-3xl flex-col gap-8">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-lg font-bold text-ink-900">{section.heading}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{section.body}</p>
            </section>
          ))}
        </div>
      </Container>
    </div>
  );
}
