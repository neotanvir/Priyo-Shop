/**
 * Homepage hero slides: pure types and validation (no database access, so it is
 * importable from client components and tests). Storage lives in heroSlidesStore.ts.
 */
export const HERO_SLIDES_KEY = "homepage_hero_slides";
export const MAX_HERO_SLIDES = 8;
const MAX_ALT_LENGTH = 200;
const MAX_URL_LENGTH = 2000;
const DEFAULT_ALT = "প্রিয় শপ";

export interface HeroSlide {
  id: string;
  imageUrl: string;
  alt: string;
  /** Where a click goes: a site path ("/products") or an https URL. Optional. */
  linkUrl?: string;
}

/**
 * Placeholder slides (generated artwork in public/storefront/slides) shown until an admin saves the
 * slider for the first time. Saving an empty list afterwards switches to the standard banner instead.
 */
export const DEFAULT_HERO_SLIDES: readonly HeroSlide[] = [
  { id: "default-1", imageUrl: "/storefront/slides/slide-1.svg", alt: "প্রিয় শপ — শীতের সঙ্গী, সাশ্রয়ী শাল", linkUrl: "/products" },
  { id: "default-2", imageUrl: "/storefront/slides/slide-2.svg", alt: "৫০০ টাকার নিচে শাল", linkUrl: "/collections/under-500" },
  { id: "default-3", imageUrl: "/storefront/slides/slide-3.svg", alt: "ক্যাশ অন ডেলিভারি", linkUrl: "/delivery" },
];

export type HeroSlideInput = {
  id?: string;
  imageUrl?: unknown;
  alt?: unknown;
  linkUrl?: unknown;
};

/** Images: an https URL (Cloudinary etc.) or a path inside this site. Never javascript:/data:. */
export function isSafeImageUrl(value: string): boolean {
  if (!value || value.length > MAX_URL_LENGTH) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** Links: a path inside this site or an https URL. */
export function isSafeLinkUrl(value: string): boolean {
  return isSafeImageUrl(value);
}

export type HeroSlidesValidation = { ok: true; slides: HeroSlide[] } | { ok: false; error: string };

/** Validates admin input strictly (used when saving). */
export function validateHeroSlides(input: readonly HeroSlideInput[]): HeroSlidesValidation {
  if (!Array.isArray(input)) return { ok: false, error: "Slides must be a list." };
  if (input.length > MAX_HERO_SLIDES) {
    return { ok: false, error: `You can add at most ${MAX_HERO_SLIDES} slides.` };
  }

  const slides: HeroSlide[] = [];
  for (let index = 0; index < input.length; index += 1) {
    const item = input[index];
    const label = `Slide ${index + 1}`;
    const imageUrl = typeof item.imageUrl === "string" ? item.imageUrl.trim() : "";
    if (!imageUrl) return { ok: false, error: `${label}: please upload or choose an image.` };
    if (!isSafeImageUrl(imageUrl)) {
      return { ok: false, error: `${label}: the image address must start with https:// or /.` };
    }
    const linkUrl = typeof item.linkUrl === "string" ? item.linkUrl.trim() : "";
    if (linkUrl && !isSafeLinkUrl(linkUrl)) {
      return { ok: false, error: `${label}: the link must be a site path like /products or an https:// address.` };
    }
    const alt = (typeof item.alt === "string" ? item.alt.trim() : "").slice(0, MAX_ALT_LENGTH);
    slides.push({
      id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : `slide-${index + 1}`,
      imageUrl,
      alt: alt || DEFAULT_ALT,
      ...(linkUrl ? { linkUrl } : {}),
    });
  }
  return { ok: true, slides };
}

/** Lenient read of stored JSON: drops anything invalid instead of failing the homepage. */
export function normalizeStoredHeroSlides(value: unknown): HeroSlide[] {
  const list = value && typeof value === "object" && Array.isArray((value as { slides?: unknown }).slides)
    ? ((value as { slides: unknown[] }).slides as HeroSlideInput[])
    : [];
  const slides: HeroSlide[] = [];
  for (const item of list.slice(0, MAX_HERO_SLIDES)) {
    if (!item || typeof item !== "object") continue;
    const result = validateHeroSlides([item]);
    if (result.ok) slides.push({ ...result.slides[0], id: typeof item.id === "string" && item.id ? item.id : `slide-${slides.length + 1}` });
  }
  return slides;
}
