/**
 * Pure helpers for the "Sync images from the site" admin action: finding image
 * URLs that the site already uses (product galleries, variant images, category
 * images, homepage slider and poster) but that have no MediaAsset row — e.g.
 * Cloudinary URLs pasted by hand — and planning the missing rows.
 *
 * Only Cloudinary URLs are registered (the one provider with a working backend,
 * see the MediaProvider enum); everything else is skipped, never deleted.
 */

export interface SiteImageAssetDraft {
  provider: "CLOUDINARY";
  providerId: string;
  originalUrl: string;
  publicUrl: string;
  mimeType: string | null;
  folder: string | null;
}

export interface SyncPlan {
  /** MediaAsset rows to create (deduped, not yet registered). */
  created: SiteImageAssetDraft[];
  /** Unique URLs whose providerId is already registered — re-running sync is a no-op. */
  skippedExisting: number;
  /** Unique URLs that are not https Cloudinary delivery URLs (site files, other hosts). */
  skippedOther: number;
}

/** Leading Cloudinary transformation segments, e.g. w_800, h_600, c_fill, f_auto. */
const TRANSFORM_SEGMENT =
  /^(?:a|ar|b|bo|br|c|co|d|dl|dn|dpr|e|f|fl|g|h|ki|kn|l|o|p|pg|q|r|sa|so|sp|t|u|vs|w|x|y|z)_[^/]*$/i;

const EXTENSION_MIME: Record<string, string> = {
  avif: "image/avif",
  bmp: "image/bmp",
  gif: "image/gif",
  ico: "image/x-icon",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
};

/**
 * Turns a Cloudinary delivery URL into the MediaAsset fields we can derive
 * without asking the provider. Returns null for anything else (site-relative
 * paths, other hosts, non-image deliveries) — the caller skips those.
 *
 *   https://res.cloudinary.com/demo/image/upload/v1690000001/priyo-shop/media/abc.jpg
 *   → providerId "priyo-shop/media/abc", folder "priyo-shop/media", image/jpeg
 *
 *   …/image/upload/w_800,h_600,c_fill/v1/priyo-shop/products/p1/img.webp
 *   → providerId "priyo-shop/products/p1/img" (transformations and version dropped)
 */
export function cloudinaryAssetFromUrl(raw: string): SiteImageAssetDraft | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com") return null;

  const segments = url.pathname.split("/").filter(Boolean);
  const uploadIndex = segments.lastIndexOf("upload");
  if (uploadIndex < 1 || segments[uploadIndex - 1] !== "image") return null;

  const path = segments
    .slice(uploadIndex + 1)
    .filter((segment) => !/^v\d+$/.test(segment) && !TRANSFORM_SEGMENT.test(segment));
  if (path.length === 0) return null;

  const filename = path[path.length - 1];
  const dot = filename.lastIndexOf(".");
  const extension = dot > 0 ? filename.slice(dot + 1).toLowerCase() : "";
  if (dot > 0) path[path.length - 1] = filename.slice(0, dot);

  const providerId = path.join("/");
  if (!providerId || providerId.endsWith("/")) return null;
  const folder = providerId.includes("/") ? providerId.slice(0, providerId.lastIndexOf("/")) : null;

  return {
    provider: "CLOUDINARY",
    providerId,
    originalUrl: raw.trim(),
    publicUrl: raw.trim(),
    mimeType: EXTENSION_MIME[extension] ?? null,
    folder,
  };
}

/** Plans which of the used URLs still need a MediaAsset row. Pure — no database. */
export function planSyncAssets(usedUrls: readonly string[], existingProviderIds: readonly string[]): SyncPlan {
  const registered = new Set(existingProviderIds);
  const planned = new Set<string>();
  const plan: SyncPlan = { created: [], skippedExisting: 0, skippedOther: 0 };

  for (const raw of usedUrls) {
    const url = raw.trim();
    if (!url) continue;
    const draft = cloudinaryAssetFromUrl(url);
    if (!draft) {
      plan.skippedOther++;
      continue;
    }
    if (registered.has(draft.providerId) || planned.has(draft.providerId)) {
      plan.skippedExisting++;
      continue;
    }
    planned.add(draft.providerId);
    plan.created.push(draft);
  }

  return plan;
}
