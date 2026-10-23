"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import TopProgressBar from "@/components/layout/TopProgressBar";
import AnnouncementBar from "@/components/layout/AnnouncementBar";
import SiteHeader from "@/components/layout/SiteHeader";
import NavBar from "@/components/layout/NavBar";
import SiteFooter from "@/components/layout/SiteFooter";
import CartDrawer from "@/components/cart/CartDrawer";
import MobileBottomNav from "@/components/layout/MobileBottomNav";

import type { SiteFooterContactInfo, SiteIdentityInfo } from "@/lib/homepage/cmsSettings";
import type { NavCategoryInput } from "@/data/navigation";
import LanguagePrompt from "@/components/i18n/LanguagePrompt";

/**
 * Renders the storefront chrome (announcement bar, header, nav, cart drawer,
 * skip link) around page content — but only for storefront routes. The `/admin`
 * area is fully isolated: it ships its own shell (`AdminShell`) and must not
 * inherit any storefront UI, so this frame passes admin children straight
 * through with no chrome.
 */
export default function StorefrontFrame({
  children,
  footerContactInfo,
  siteIdentity,
  categories,
  announcement,
  showLanguagePrompt,
}: {
  children: ReactNode;
  footerContactInfo?: SiteFooterContactInfo;
  siteIdentity?: SiteIdentityInfo;
  /** Every category the admin added, for the header menu and the footer. */
  categories: readonly NavCategoryInput[];
  /** The announcement bar to show, or null when it is off, empty or closed by the visitor. */
  announcement: { message: string; linkUrl?: string; signature: string } | null;
  /** True until the visitor has chosen a language once. */
  showLanguagePrompt: boolean;
}) {
  const pathname = usePathname();
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <Suspense fallback={null}>
        <TopProgressBar />
      </Suspense>
      {announcement && (
        <AnnouncementBar
          message={announcement.message}
          linkUrl={announcement.linkUrl}
          signature={announcement.signature}
          phone={footerContactInfo?.phone}
        />
      )}
      <SiteHeader identity={siteIdentity} />
      <NavBar categories={categories} />
      <main id="main-content">{children}</main>
      <SiteFooter contactInfo={footerContactInfo} identity={siteIdentity} categories={categories} />
      <CartDrawer />
      <MobileBottomNav />
      <LanguagePrompt show={showLanguagePrompt} />
    </>
  );
}
