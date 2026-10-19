import Link from "next/link";
import Container from "@/components/ui/Container";
import { COLLECTION_SLUGS, UNDER_PRICE_LIMIT } from "@/lib/storefront/constants";
import { formatTaka } from "@/lib/format";

/**
 * Lightweight homepage hero: pure CSS (no images, no carousel, no client JS).
 * The Bengali headline uses the Noto Sans Bengali font (`font-bengali`)
 * registered by the root layout.
 */
export default function HeroBanner() {
  return (
    <section aria-labelledby="hero-heading" className="bg-gradient-to-br from-primary-50 via-white to-primary-100">
      <Container className="flex flex-col items-start gap-5 py-10 sm:py-14 lg:py-16">
        <p className="rounded-full bg-primary-600/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary-700">
          Shawls for men &amp; women
        </p>
        <h1
          id="hero-heading"
          lang="bn"
          className="max-w-2xl font-bengali text-3xl font-bold leading-snug text-ink-900 sm:text-4xl lg:text-5xl"
        >
          শীতের সঙ্গী, সাশ্রয়ী শাল
        </h1>
        <p className="max-w-xl text-base text-ink-600">
          Affordable shawls for the winter season, with prices below {formatTaka(UNDER_PRICE_LIMIT)}. Pay on delivery
          at checkout.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/products"
            className="inline-flex h-12 items-center rounded-full bg-primary-600 px-6 text-base font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            Shop all shawls
          </Link>
          <Link
            href={`/collections/${COLLECTION_SLUGS.UNDER_500}`}
            className="inline-flex h-12 items-center rounded-full border border-primary-600 px-6 text-base font-semibold text-primary-700 transition-colors hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            Under BDT {UNDER_PRICE_LIMIT}
          </Link>
        </div>
      </Container>
    </section>
  );
}
