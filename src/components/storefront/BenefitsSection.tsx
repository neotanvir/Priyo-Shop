import { Banknote, MapPin, ShoppingBag, UserCheck } from "lucide-react";
import Container from "@/components/ui/Container";
import { UNDER_PRICE_LIMIT } from "@/lib/storefront/constants";
import { formatTaka } from "@/lib/format";

/**
 * Concise benefits strip. Every item describes behaviour the checkout
 * actually implements (cash on delivery, guest checkout, delivery charge
 * shown before ordering) or a fact about the catalogue — no unverifiable
 * claims about materials, origin, ratings, sales volume or return terms.
 */
const BENEFITS = [
  {
    icon: Banknote,
    title: "Cash on delivery",
    description: "Pay when your order arrives.",
  },
  {
    icon: UserCheck,
    title: "No account needed",
    description: "Order as a guest, or sign in to track orders.",
  },
  {
    icon: MapPin,
    title: "Delivery charge shown upfront",
    description: "See the charge for your district before you confirm.",
  },
  {
    icon: ShoppingBag,
    title: "Affordable prices",
    description: `A dedicated collection priced below ${formatTaka(UNDER_PRICE_LIMIT)}.`,
  },
] as const;

export default function BenefitsSection() {
  return (
    <section aria-labelledby="benefits-heading" className="py-6 sm:py-8">
      <Container className="flex flex-col gap-4">
        <h2 id="benefits-heading" className="text-xl font-bold text-ink-900 sm:text-2xl">
          Why shop with us
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {BENEFITS.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex flex-col gap-2 rounded-2xl border border-gray-100 bg-white p-4">
              <span className="flex size-10 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-bold text-ink-900">{title}</h3>
              <p className="text-sm text-ink-600">{description}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
