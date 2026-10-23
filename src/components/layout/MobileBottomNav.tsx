"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Search, ShoppingCart, User } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useAuth } from "@/components/auth/AuthProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { formatCount } from "@/lib/i18n/translate";

const itemClass =
  "relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-600";

function tone(active: boolean): string {
  return active ? "text-primary-700" : "text-ink-600";
}

/**
 * Mobile-only bottom navigation: Home, Categories, Search, Cart, Account.
 * Hidden from `lg` up, where the header carries the same destinations.
 */
export default function MobileBottomNav() {
  const { tr, locale } = useLocale();
  const pathname = usePathname();
  const { totals, openCart } = useCart();
  const { user } = useAuth();
  const count = totals.itemCount;
  const accountHref = user ? "/profile" : "/login";

  return (
    <nav
      aria-label={tr("মোবাইল মেনু")}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-gray-100 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden"
    >
      <Link href="/" className={`${itemClass} ${tone(pathname === "/")}`} aria-current={pathname === "/" ? "page" : undefined}>
        <Home className="size-5" aria-hidden="true" />
        
        {tr("হোম")}
      </Link>
      <Link
        href="/categories"
        className={`${itemClass} ${tone(pathname.startsWith("/categories"))}`}
        aria-current={pathname.startsWith("/categories") ? "page" : undefined}
      >
        <LayoutGrid className="size-5" aria-hidden="true" />
        
        {tr("ক্যাটাগরি")}
      </Link>
      <Link
        href="/search"
        className={`${itemClass} ${tone(pathname.startsWith("/search"))}`}
        aria-current={pathname.startsWith("/search") ? "page" : undefined}
      >
        <Search className="size-5" aria-hidden="true" />
        
        {tr("খুঁজুন")}
      </Link>
      <button
        type="button"
        onClick={openCart}
        aria-label={tr("কার্ট খুলুন ({0}টি পণ্য)", { 0: formatCount(locale, count) })}
        className={`${itemClass} ${tone(pathname.startsWith("/cart"))}`}
      >
        <span className="relative">
          <ShoppingCart className="size-5" aria-hidden="true" />
          {count > 0 && (
            <span
              className="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-primary-600 text-[10px] font-semibold text-on-primary"
              aria-hidden="true"
            >
              {count}
            </span>
          )}
        </span>
        
        {tr("কার্ট")}
      </button>
      <Link
        href={accountHref}
        className={`${itemClass} ${tone(pathname.startsWith("/profile") || pathname.startsWith("/login"))}`}
      >
        <User className="size-5" aria-hidden="true" />
        
        {tr("অ্যাকাউন্ট")}
      </Link>
    </nav>
  );
}
