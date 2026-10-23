import { Banknote, MapPin, ShoppingBag, UserCheck } from "lucide-react";
import Container from "@/components/ui/Container";
import { getI18n } from "@/lib/i18n/server";

/**
 * Concise benefits strip. Every item describes behaviour the checkout
 * actually implements (cash on delivery, guest checkout, delivery charge
 * shown before ordering) or a fact about the catalogue — no unverifiable
 * claims about materials, origin, ratings, sales volume, delivery times or
 * return terms.
 */
const BENEFITS = [
  {
    icon: Banknote,
    title: "ক্যাশ অন ডেলিভারি",
    description: "চেকআউটে ক্যাশ অন ডেলিভারি বেছে নেওয়া যায়।",
  },
  {
    icon: UserCheck,
    title: "অ্যাকাউন্ট ছাড়াই অর্ডার",
    description: "অতিথি হিসেবে অর্ডার করুন, চাইলে অ্যাকাউন্ট খুলে অর্ডার ট্র্যাক করুন।",
  },
  {
    icon: MapPin,
    title: "ডেলিভারি চার্জ আগেই জানুন",
    description: "অর্ডার নিশ্চিত করার আগে আপনার ঠিকানার ডেলিভারি চার্জ দেখানো হয়।",
  },
  {
    icon: ShoppingBag,
    title: "সাশ্রয়ী দাম",
    description: "৫০০ টাকার নিচের শালের জন্য আলাদা সংগ্রহ আছে।",
  },
] as const;

export default async function BenefitsSection() {
  const { tr, locale } = await getI18n();
  return (
    <section aria-labelledby="benefits-heading" className="py-6 sm:py-8" lang={locale}>
      <Container className="flex flex-col gap-4">
        <h2 id="benefits-heading" className="text-xl font-bold text-ink-900 sm:text-2xl">
          
          {tr("কেন Priyo Shop")}
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {BENEFITS.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex flex-col gap-2 rounded-2xl border border-gray-100 bg-white p-4">
              <span className="flex size-10 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-bold text-ink-900">{tr(title)}</h3>
              <p className="text-sm text-ink-600">{tr(description)}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
