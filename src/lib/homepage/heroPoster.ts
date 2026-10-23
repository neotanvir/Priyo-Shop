/**
 * Homepage offer poster (beside the slider): pure types and validation (no database access, so it is
 * importable from client components and tests). Storage lives in heroPosterStore.ts.
 */
import { isSafeImageUrl, isSafeLinkUrl } from "./heroSlides";

export const HERO_POSTER_KEY = "homepage_hero_poster";
const MAX_ALT_LENGTH = 200;
const DEFAULT_ALT = "প্রিয় শপ অফার";

export interface HeroPoster {
  enabled: boolean;
  side: "left" | "right";
  imageUrl: string;
  alt: string;
  /** Where a click goes: a site path ("/products") or an https URL. Optional. */
  linkUrl?: string;
}

export type HeroPosterInput = {
  enabled?: unknown;
  side?: unknown;
  imageUrl?: unknown;
  alt?: unknown;
  linkUrl?: unknown;
};

export type HeroPosterValidation = { ok: true; poster: HeroPoster } | { ok: false; error: string };

/** Validates admin input strictly (used when saving). */
export function validateHeroPoster(input: HeroPosterInput): HeroPosterValidation {
  const side = input.side === "left" || input.side === "right" ? input.side : null;
  if (!side) return { ok: false, error: "The poster side must be left or right." };

  const enabled = input.enabled === true;
  const imageUrl = typeof input.imageUrl === "string" ? input.imageUrl.trim() : "";
  if (enabled && !imageUrl) {
    return { ok: false, error: "Please upload or choose a poster image, or turn the poster off." };
  }
  if (imageUrl && !isSafeImageUrl(imageUrl)) {
    return { ok: false, error: "The poster image address must start with https:// or /." };
  }

  const linkUrl = typeof input.linkUrl === "string" ? input.linkUrl.trim() : "";
  if (linkUrl && !isSafeLinkUrl(linkUrl)) {
    return { ok: false, error: "The poster link must be a site path like /products or an https:// address." };
  }

  const alt = (typeof input.alt === "string" ? input.alt.trim() : "").slice(0, MAX_ALT_LENGTH);
  return {
    ok: true,
    poster: { enabled, side, imageUrl, alt: alt || DEFAULT_ALT, ...(linkUrl ? { linkUrl } : {}) },
  };
}

/**
 * Lenient read of stored JSON: anything unusable means "no poster", so a broken stored value never
 * changes the homepage (the slider simply stays full width).
 */
export function normalizeStoredHeroPoster(value: unknown): HeroPoster | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const result = validateHeroPoster(value as HeroPosterInput);
  if (!result.ok) return null;
  // A poster that is off, or on without a usable image, must not affect the homepage.
  if (!result.poster.enabled || !result.poster.imageUrl) return null;
  return result.poster;
}
