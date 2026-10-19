import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy | Priyo Shop",
  description: "What personal information Priyo Shop collects, why, and how it is used.",
  path: "/privacy",
});

const sections = [
  {
    heading: "Information we collect",
    body: "When you order or create an account we collect your name, phone number, delivery address and, optionally, your email address. We also keep your order history and basic technical information needed to run the website.",
  },
  {
    heading: "How we use it",
    body: "We use this information to process and deliver your orders, contact you about them, provide your account, and respond to your questions.",
  },
  {
    heading: "Sharing",
    body: "We share your name, phone number and delivery address with the courier delivering your order. We do not sell your personal information.",
  },
  {
    heading: "Cookies and local storage",
    body: "The website uses cookies for sign-in sessions and browser storage to remember the contents of your cart.",
  },
  {
    heading: "Your choices",
    body: "You can ask us to correct or delete your account information by contacting us through the Contact Us page.",
  },
  {
    heading: "Changes to this policy",
    body: "We may update this policy from time to time. The latest version is always published on this page.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="pb-16">
      <PageHeader
        title="Privacy Policy"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]}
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
