import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, isLocale, parseLocale, type Locale } from "./locale";
import { translate, type TranslateParams } from "./translate";

/** The visitor's language for this request (Bengali unless they chose English). */
export const getLocale = cache(async (): Promise<Locale> => {
  const store = await cookies();
  return parseLocale(store.get(LOCALE_COOKIE)?.value);
});

/** True once the visitor has made a language choice (the cookie exists with a valid value). */
export async function hasChosenLocale(): Promise<boolean> {
  const store = await cookies();
  return isLocale(store.get(LOCALE_COOKIE)?.value);
}

/** Translator bound to the request language: `tr("বাংলা লেখা")` returns English for English visitors. */
export async function getTr(): Promise<(bn: string, params?: TranslateParams) => string> {
  const locale = await getLocale();
  return (bn, params) => translate(locale, bn, params);
}

/** Translator and locale in one call, for server components: `const { tr, locale } = await getI18n();` */
export async function getI18n(): Promise<{ locale: Locale; tr: (bn: string, params?: TranslateParams) => string }> {
  const locale = await getLocale();
  return { locale, tr: (bn, params) => translate(locale, bn, params) };
}
