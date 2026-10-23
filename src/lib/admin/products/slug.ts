/** Derives a URL-safe slug from a product name, e.g. "T900 Ultra Watch" → "t900-ultra-watch". */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * The same shaping as `slugify`, but for live typing in a slug field: lowercase, every run of
 * characters outside a-z0-9 (spaces, underscores, punctuation, Bengali letters) becomes a single
 * "-", and leading/trailing dashes are kept so the admin can keep typing "kashmiri-".
 * `slugify` (still used on save, server-side) does the final trimming.
 */
export function liveSlug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
