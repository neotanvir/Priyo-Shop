import Link from "next/link";
import Container from "@/components/ui/Container";
import { buildPrimaryNavLinks, type NavCategoryInput } from "@/data/navigation";
import { useLocale } from "@/components/i18n/LocaleProvider";

/**
 * Primary navigation. A server-rendered, JavaScript-free list: on mobile it
 * scrolls horizontally rather than collapsing behind a hamburger menu, so every
 * destination stays one tap away.
 */
export default function NavBar({ categories }: { categories: readonly NavCategoryInput[] }) {
  const { tr, locale } = useLocale();
  const primaryNavLinks = buildPrimaryNavLinks(categories);

  return (
    <nav aria-label={tr("প্রধান মেনু")} lang={locale} className="border-b border-gray-100 bg-white">
      <Container>
        <ul className="flex items-center gap-1 overflow-x-auto py-2 text-sm font-medium text-ink-800 sm:gap-2 lg:gap-4">
          {primaryNavLinks.map((link) => (
            <li key={link.href} className="shrink-0">
              <Link
                href={link.href}
                className="block rounded-lg px-3 py-2 transition-colors hover:bg-primary-50 hover:text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                {tr(link.label)}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </nav>
  );
}
