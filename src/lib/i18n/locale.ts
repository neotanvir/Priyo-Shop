/**
 * Site language. Bengali is the default; English is opt-in. The visitor's choice lives in a cookie so the
 * server can render the right language on the first byte (no flash), and so a visitor is asked only once.
 */
export const LOCALES = ["bn", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "bn";
/** Set once the visitor has chosen (or dismissed the chooser), so the language prompt is shown a single time. */
export const LOCALE_COOKIE = "priyo_lang";
export const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function parseLocale(value: string | undefined | null): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export const LOCALE_LABELS: Record<Locale, { native: string; short: string }> = {
  bn: { native: "বাংলা", short: "বাং" },
  en: { native: "English", short: "EN" },
};
