"use client";

import { useLocale } from "@/components/i18n/LocaleProvider";
import { LOCALE_LABELS, type Locale } from "@/lib/i18n/locale";

const OPTIONS: readonly Locale[] = ["bn", "en"];

/**
 * Header language switch: a compact segmented control showing both languages side
 * by side. The ACTIVE language is filled with the primary colour (`aria-pressed`),
 * so it is always obvious which language the site is in; the inactive one is the
 * button that switches to it (same cookie/refresh behaviour as before). The pill
 * stays 36 px tall visually — each option's hit area is extended to 44 px with an
 * invisible ::after strip, so the header height never changes.
 */
export default function LanguageToggle({ className = "" }: { className?: string }) {
  const { locale, setLocale, tr } = useLocale();

  return (
    <div
      role="group"
      aria-label={tr("ভাষা")}
      className={`inline-flex h-9 shrink-0 items-center rounded-full border border-gray-200 bg-white text-xs font-bold sm:text-sm ${className}`}
    >
      {OPTIONS.map((option, index) => {
        const active = locale === option;
        return (
          <button
            key={option}
            type="button"
            lang={option}
            aria-label={LOCALE_LABELS[option].native}
            aria-pressed={active}
            onClick={() => {
              if (!active) setLocale(option);
            }}
            className={`relative flex h-full items-center whitespace-nowrap px-3 transition-colors after:absolute after:left-0 after:right-0 after:-top-2 after:-bottom-2 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-600 ${
              index === 0 ? "rounded-l-full" : "rounded-r-full"
            } ${
              active
                ? "bg-primary-600 text-white"
                : "text-ink-800 hover:bg-primary-50 hover:text-primary-700"
            }`}
          >
            {/* Bengali shrinks to "বাং" on phones so the pill never pushes the other icons away. */}
            {option === "bn" ? (
              <>
                <span className="sm:hidden" aria-hidden="true">
                  {LOCALE_LABELS.bn.short}
                </span>
                <span className="hidden sm:inline">{LOCALE_LABELS.bn.native}</span>
              </>
            ) : (
              LOCALE_LABELS.en.short
            )}
          </button>
        );
      })}
    </div>
  );
}
