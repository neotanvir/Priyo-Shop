/**
 * Announcement bar (the thin strip above the header): pure types and validation, safe to import from
 * client components and tests. Storage lives in announcementStore.ts.
 */
export const ANNOUNCEMENT_KEY = "announcement_bar";
export const ANNOUNCEMENT_DISMISS_COOKIE = "priyo_announce_dismissed";
const MAX_TEXT_LENGTH = 200;
const MAX_URL_LENGTH = 2000;

export interface AnnouncementBarConfig {
  enabled: boolean;
  /** Message in Bengali (the site's default language). */
  text: string;
  /** Optional English message, shown to visitors who chose English. */
  textEn: string;
  /** Optional link: a site path or an https address. */
  linkUrl: string;
}

export const DEFAULT_ANNOUNCEMENT: AnnouncementBarConfig = {
  enabled: true,
  text: "চেকআউটে ক্যাশ অন ডেলিভারি বেছে নেওয়া যায়",
  textEn: "Cash on delivery is available at checkout",
  linkUrl: "",
};

function isSafeLink(value: string): boolean {
  if (!value || value.length > MAX_URL_LENGTH) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export type AnnouncementValidation = { ok: true; config: AnnouncementBarConfig } | { ok: false; error: string };

/** Strict validation for what an admin saves. */
export function validateAnnouncement(input: Partial<Record<keyof AnnouncementBarConfig, unknown>>): AnnouncementValidation {
  const text = typeof input.text === "string" ? input.text.trim() : "";
  const textEn = typeof input.textEn === "string" ? input.textEn.trim() : "";
  const linkUrl = typeof input.linkUrl === "string" ? input.linkUrl.trim() : "";
  const enabled = input.enabled === true;

  if (text.length > MAX_TEXT_LENGTH || textEn.length > MAX_TEXT_LENGTH) {
    return { ok: false, error: `Each message can be at most ${MAX_TEXT_LENGTH} characters.` };
  }
  if (enabled && !text && !textEn) {
    return { ok: false, error: "Write a message, or turn the announcement bar off." };
  }
  if (linkUrl && !isSafeLink(linkUrl)) {
    return { ok: false, error: "The link must be a site path like /products or an https:// address." };
  }
  return { ok: true, config: { enabled, text, textEn, linkUrl } };
}

/** Lenient read of stored JSON; anything unusable falls back to the default message. */
export function normalizeStoredAnnouncement(value: unknown): AnnouncementBarConfig {
  if (!value || typeof value !== "object") return { ...DEFAULT_ANNOUNCEMENT };
  const result = validateAnnouncement(value as Partial<Record<keyof AnnouncementBarConfig, unknown>>);
  return result.ok ? result.config : { ...DEFAULT_ANNOUNCEMENT };
}

/** Message for a language, falling back to the other one when only one is written. */
export function announcementMessage(config: AnnouncementBarConfig, locale: "bn" | "en"): string {
  return locale === "en" ? config.textEn || config.text : config.text || config.textEn;
}

/** Short stable fingerprint: a visitor who closed the bar sees it again once the message changes. */
export function announcementSignature(config: AnnouncementBarConfig): string {
  const source = `${config.text}|${config.textEn}|${config.linkUrl}`;
  let hash = 5381;
  for (let index = 0; index < source.length; index += 1) {
    hash = ((hash << 5) + hash + source.charCodeAt(index)) | 0;
  }
  return (hash >>> 0).toString(36);
}
