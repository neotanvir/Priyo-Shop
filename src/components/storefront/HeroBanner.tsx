import Link from "next/link";
import Container from "@/components/ui/Container";
import { COLLECTION_SLUGS } from "@/lib/storefront/constants";
import { getI18n } from "@/lib/i18n/server";

/**
 * Lightweight homepage hero: pure CSS (no images, no carousel, no client JS).
 * The Bengali headline uses the Noto Sans Bengali font (`font-bengali`)
 * registered by the root layout.
 */
export default async function HeroBanner() {
  const { tr, locale } = await getI18n();
  return (
    <section aria-labelledby="hero-heading" className="relative bg-gradient-to-br from-primary-50 via-[#fdf8f1] to-primary-100">
      <Container className="flex flex-col items-start gap-5 py-10 sm:py-14 lg:py-16">
        <p lang={locale} className="rounded-full bg-primary-600/10 px-3 py-1 text-sm font-semibold text-primary-700">
          
          {tr("প্রিয় শপ · Priyo Shop")}
        </p>
        <h1
          id="hero-heading"
          lang={locale}
          className="max-w-2xl font-bengali text-3xl font-bold leading-snug text-ink-900 sm:text-4xl lg:text-5xl"
        >
          
          {tr("শীতের সঙ্গী, সাশ্রয়ী শাল")}
        </h1>
        <p lang={locale} className="max-w-xl text-base leading-relaxed text-ink-600">
          
          {tr("মহিলা ও পুরুষ—দুজনের জন্য সাশ্রয়ী দামের শাল। ৫০০ টাকার নিচের শালের আলাদা সংগ্রহ আছে। চেকআউটে ক্যাশ অন ডেলিভারি বেছে নেওয়া যায়।")}
        </p>
        <p className="text-sm text-ink-600">Affordable shawls for women and men.</p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/products"
            lang={locale}
            className="inline-flex h-12 items-center rounded-full bg-primary-600 px-6 text-base font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            
            {tr("সব শাল দেখুন")}
          </Link>
          <Link
            href={`/collections/${COLLECTION_SLUGS.UNDER_500}`}
            lang={locale}
            className="inline-flex h-12 items-center rounded-full border border-primary-600 px-6 text-base font-semibold text-primary-700 transition-colors hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            
            {tr("৫০০ টাকার নিচে")}
          </Link>
        </div>
      </Container>
    </section>
  );
}
