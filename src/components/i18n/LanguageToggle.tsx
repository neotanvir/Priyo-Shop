"use client";

import { Globe } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { LOCALE_LABELS } from "@/lib/i18n/locale";

/** Header button that switches between Bengali and English. It names the language it will switch TO. */
export default function LanguageToggle({ className = "" }: { className?: string }) {
  const { locale, setLocale, tr } = useLocale();
  const target = locale === "bn" ? "en" : "bn";

  return (
    <button
      type="button"
      onClick={() => setLocale(target)}
      aria-label={`${tr("ভাষা পরিবর্তন করুন")}: ${LOCALE_LABELS[target].native}`}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-sm font-semibold text-ink-800 transition-colors hover:border-primary-300 hover:text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${className}`}
    >
      <Globe className="size-4 text-primary-700" aria-hidden="true" />
      <span lang={target}>{LOCALE_LABELS[target].native}</span>
    </button>
  );
}
