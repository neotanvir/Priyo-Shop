"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE_SECONDS,
  type Locale,
} from "@/lib/i18n/locale";
import { formatCount, translate, type TranslateParams } from "@/lib/i18n/translate";

interface LocaleContextValue {
  locale: Locale;
  /** `tr("বাংলা লেখা")` — English for English visitors, the Bengali text otherwise. */
  tr: (bn: string, params?: TranslateParams) => string;
  count: (value: number) => string;
  /** Saves the choice in a cookie and re-renders the page in that language. */
  setLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function writeLocaleCookie(locale: Locale) {
  try {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
  } catch {
    // Cookies blocked: the page still switches for this view via refresh failing quietly.
  }
}

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const router = useRouter();

  const setLocale = useCallback(
    (next: Locale) => {
      writeLocaleCookie(next);
      router.refresh();
    },
    [router],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      tr: (bn, params) => translate(locale, bn, params),
      count: (amount) => formatCount(locale, amount),
      setLocale,
    }),
    [locale, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** Language helpers for client components. Falls back to Bengali outside the provider. */
export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (context) return context;
  return {
    locale: "bn",
    tr: (bn, params) => translate("bn", bn, params),
    count: (amount) => formatCount("bn", amount),
    setLocale: () => undefined,
  };
}
