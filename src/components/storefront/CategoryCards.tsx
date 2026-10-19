import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import Container from "@/components/ui/Container";
import { PRIMARY_CATEGORIES } from "@/lib/storefront/constants";

/** The two primary shawl categories as large, tappable cards. Server component. */
export default function CategoryCards({ counts }: { counts: Record<string, number> }) {
  return (
    <section aria-labelledby="categories-heading" className="py-6 sm:py-8">
      <Container className="flex flex-col gap-4">
        <h2 id="categories-heading" className="text-xl font-bold text-ink-900 sm:text-2xl">
          Shop by category
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {PRIMARY_CATEGORIES.map((category) => {
            const count = counts[category.slug];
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
                    <span className="block text-lg font-bold text-ink-900">{category.name}</span>
                    <span className="mt-0.5 block text-sm text-ink-600">{category.description}</span>
                    {typeof count === "number" && (
                      <span className="mt-1 block text-xs font-medium text-ink-600">
                        {count} {count === 1 ? "product" : "products"}
                      </span>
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
