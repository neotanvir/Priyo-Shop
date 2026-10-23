import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import Container from "@/components/ui/Container";
import { buildPrimaryNavLinks, splitPrimaryNavLinks, type NavCategoryInput } from "@/data/navigation";
import { useLocale } from "@/components/i18n/LocaleProvider";
import type { NavLink } from "@/lib/types";

const LINK_CLASSES =
  "block rounded-lg px-3 py-2 text-sm font-medium text-ink-800 transition-colors hover:bg-primary-50 hover:text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600";
const ACTIVE_CLASSES = "bg-primary-50 text-primary-700";

/**
 * Primary navigation. On large screens the first links sit inline and the rest
 * hide behind an "আরও" disclosure (native <details> with a small script only for
 * outside-click/Escape/route-change closing). On phones and tablets a single
 * "ক্যাটাগরি" button opens an overlay panel with every link as a large tap
 * target — nothing scrolls sideways anymore.
 */
export default function NavBar({ categories }: { categories: readonly NavCategoryInput[] }) {
  const { tr, locale } = useLocale();
  const pathname = usePathname();
  const allLinks = buildPrimaryNavLinks(categories);
  const { inline, overflow } = splitPrimaryNavLinks(allLinks);

  const [moreOpen, setMoreOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
        setPanelOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMoreOpen(false);
        setPanelOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Following a link closes whichever menu it was in.
  useEffect(() => {
    setMoreOpen(false);
    setPanelOpen(false);
  }, [pathname]);

  // The phone panel puts "সব শাল" on top, then every link in menu order.
  const panelLinks: NavLink[] = [
    ...allLinks.filter((link) => link.href === "/products"),
    ...allLinks.filter((link) => link.href !== "/products"),
  ];

  return (
    <nav ref={navRef} aria-label={tr("প্রধান মেনু")} lang={locale} className="relative border-b border-gray-100 bg-white">
      <Container>
        {/* Large screens: first links inline, the rest behind "আরও". */}
        <ul className="hidden items-center gap-1 py-2 text-sm font-medium text-ink-800 lg:flex lg:gap-2">
          {inline.map((link) => (
            <li key={link.href} className="shrink-0">
              <Link
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className={`${LINK_CLASSES} ${pathname === link.href ? ACTIVE_CLASSES : ""}`}
              >
                {tr(link.label)}
              </Link>
            </li>
          ))}
          {overflow.length > 0 && (
            <li className="shrink-0">
              <details open={moreOpen} className="relative">
                <summary
                  onClick={(event) => {
                    event.preventDefault();
                    setMoreOpen((open) => !open);
                  }}
                  aria-expanded={moreOpen}
                  className={`${LINK_CLASSES} flex cursor-pointer list-none items-center gap-1 [&::-webkit-details-marker]:hidden`}
                >
                  {tr("আরও")}
                  <ChevronDown
                    className={`size-4 transition-transform ${moreOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </summary>
                <div className="absolute right-0 top-full z-30 mt-1 w-[30rem] max-w-[calc(100vw-4rem)] rounded-xl border border-gray-100 bg-white p-2 shadow-xl">
                  <ul className="grid grid-cols-2 xl:grid-cols-3">
                    {overflow.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          aria-current={pathname === link.href ? "page" : undefined}
                          className={`${LINK_CLASSES} ${pathname === link.href ? ACTIVE_CLASSES : ""} flex min-h-11 items-center`}
                        >
                          {tr(link.label)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            </li>
          )}
        </ul>

        {/* Phones/tablets: one compact row, no sideways scrolling. */}
        <div className="flex items-center py-1 lg:hidden">
          <button
            type="button"
            onClick={() => setPanelOpen((open) => !open)}
            aria-expanded={panelOpen}
            aria-controls="primary-nav-panel"
            className="flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-ink-900 transition-colors hover:bg-primary-50 hover:text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            {tr("ক্যাটাগরি")}
            <ChevronDown
              className={`size-4 transition-transform ${panelOpen ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </Container>

      {panelOpen && (
        <div id="primary-nav-panel" className="absolute inset-x-0 top-full z-30 border-b border-gray-100 bg-white shadow-xl lg:hidden">
          <Container className="py-2">
            <ul className="grid grid-cols-2 gap-1">
              {panelLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={pathname === link.href ? "page" : undefined}
                    onClick={() => setPanelOpen(false)}
                    className={`${LINK_CLASSES} ${pathname === link.href ? ACTIVE_CLASSES : ""} flex min-h-11 items-center`}
                  >
                    {tr(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </div>
      )}
    </nav>
  );
}
