import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/layout/PageHeader";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Returns & Refunds | Priyo Shop",
  description: "How to contact Priyo Shop if there is a problem with your order.",
  path: "/returns",
});

export default function ReturnsPage() {
  return (
    <div className="pb-16">
      <PageHeader
        title="Returns & Refunds"
        description="What to do if something is wrong with your order."
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Returns & Refunds" }]}
      />

      <Container className="mt-10 flex max-w-3xl flex-col gap-4 text-sm leading-relaxed text-ink-600">
        <p>
          If your order arrives damaged, defective, or different from what you ordered, please{" "}
          <Link href="/contact" className="font-semibold text-primary-700 hover:underline">
            contact us
          </Link>{" "}
          as soon as possible after delivery, with your order number and a short description of the problem.
        </p>
        <p>We review each request individually and will tell you the outcome and any next steps.</p>
      </Container>
    </div>
  );
}
