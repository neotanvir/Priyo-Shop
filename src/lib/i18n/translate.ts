import { EN_MESSAGES } from "./messages.en";
import type { Locale } from "./locale";

export type TranslateParams = Record<string, string | number>;

/**
 * Bengali is the source language: every customer-facing string is written in Bengali in the code and
 * looked up in EN_MESSAGES for English visitors. A string without an English entry simply stays in
 * Bengali, so a missing translation never breaks a page. `{name}` placeholders are filled from `params`.
 */
export function translate(locale: Locale, bn: string, params?: TranslateParams): string {
  const base = locale === "en" ? (EN_MESSAGES[bn] ?? bn) : bn;
  if (!params) return base;
  return base.replace(/\{(\w+)\}/g, (match, key: string) => (key in params ? String(params[key]) : match));
}

/** Numbers use Bengali digits in Bengali and Western digits in English. */
export function formatCount(locale: Locale, value: number): string {
  return value.toLocaleString(locale === "en" ? "en-US" : "bn-BD");
}
