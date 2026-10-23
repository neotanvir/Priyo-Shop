import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import Container from "@/components/ui/Container";
import type { StorefrontCategory } from "@/lib/storefront/categoryCatalog";
import { getI18n } from "@/lib/i18n/server";
import { formatCount } from "@/lib/i18n/translate";

/** Every category the admin has added, as large, tappable cards. Server component. */
export default async function CategoryCards({ categories }: { categories: StorefrontCategory[] }) {
  const { tr, locale } = await getI18n();
  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="categories-heading" className="py-6 sm:py-8">
      <Container className="flex flex-col gap-4">
        <h2 id="categories-heading" lang={locale} className="text-xl font-bold text-ink-900 sm:text-2xl">
          
          {tr("ক্যাটাগরি অনুযায়ী কিনুন")}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {categories.map((category) => {
            const count = category.productCount;
            return (
              <li key={category.slug}>
                <Link
                  href={`/categories/${category.slug}`}
                  className="group flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-shadow hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  <Image
                    src={category.image}
                    alt=""
                    width={96}
                    height={96}
                    unoptimized
                    className="size-20 shrink-0 rounded-xl bg-primary-50 sm:size-24"
                  />
                  <span className="min-w-0 flex-1">
                    <span lang={locale} className="block text-lg font-bold text-ink-900">
                      {tr(category.name)}
                    </span>
                    {category.nameEn && locale === "bn" && <span className="block text-xs text-ink-600">{category.nameEn}</span>}
                    {category.description && (
                      <span lang={locale} className="mt-1 block text-sm text-ink-600">
                        {tr(category.description)}
                      </span>
                    )}
                    {typeof count === "number" && count > 0 && (
                      <span lang={locale} className="mt-1 block text-xs font-medium text-ink-600">
                         {tr("{0}টি পণ্য", { 0: formatCount(locale, count) })} </span>
                    )}
                  </span>
                  <ArrowRight
                    className="size-5 shrink-0 text-primary-600 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
