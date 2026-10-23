"use client";

import { useState } from "react";
import Link from "next/link";
import { Phone, Truck, X } from "lucide-react";
import Container from "@/components/ui/Container";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { ANNOUNCEMENT_DISMISS_COOKIE } from "@/lib/homepage/announcement";

const DISMISS_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

interface AnnouncementBarProps {
  /** Message already chosen for the visitor's language. */
  message: string;
  /** Optional link (site path or https address). */
  linkUrl?: string;
  /** Fingerprint of the message: closing the bar hides it only until the message changes. */
  signature: string;
  phone?: string;
}

/**
 * Thin top bar: an admin-editable note (offers, delivery news, ...) plus the helpline. A visitor can close it;
 * the choice is a cookie, so the server leaves the bar out and the page does not flash or shift.
 */
export default function AnnouncementBar({ message, linkUrl, signature, phone }: AnnouncementBarProps) {
  const { tr, locale } = useLocale();
  const [closed, setClosed] = useState(false);
  const helpline = phone?.trim();

  if (closed) return null;

  function close() {
    setClosed(true);
    try {
      document.cookie = `${ANNOUNCEMENT_DISMISS_COOKIE}=${signature}; path=/; max-age=${DISMISS_MAX_AGE_SECONDS}; SameSite=Lax`;
    } catch {
      // Cookies blocked: the bar is hidden for this page view only.
    }
  }

  const text = (
    <span lang={locale} className="truncate">
      {message}
    </span>
  );

  return (
    <div className="border-b border-primary-100 bg-primary-50 text-ink-800">
      <Container className="flex h-9 items-center justify-between gap-3 text-xs">
        <p className="flex min-w-0 flex-1 items-center gap-1.5 truncate">
          <Truck className="size-3.5 shrink-0 text-primary-700" aria-hidden="true" />
          {linkUrl ? (
            <Link href={linkUrl} className="min-w-0 truncate underline-offset-2 hover:text-primary-700 hover:underline">
              {text}
            </Link>
          ) : (
            text
          )}
        </p>
        {helpline && (
          <a
            href={`tel:${helpline.replace(/\s+/g, "")}`}
            className="hidden shrink-0 items-center gap-1.5 hover:text-primary-700 sm:flex"
          >
            <Phone className="size-3.5" aria-hidden="true" />
            {helpline}
          </a>
        )}
        <button
          type="button"
          onClick={close}
          aria-label={tr("বন্ধ করুন")}
          className="-mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-ink-600 transition-colors hover:bg-primary-100 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </Container>
    </div>
  );
}
