import assert from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import { cloudinaryAssetFromUrl, planSyncAssets } from "./siteImageSync";

/** "Sync images from the site": Cloudinary URL parsing and idempotent planning. */
export function runSiteImageSyncTests() {
  console.log("=== SITE IMAGE SYNC (MEDIA LIBRARY) TESTS ===");

  // 1. Cloudinary delivery URLs are parsed into MediaAsset fields.
  {
    const simple = cloudinaryAssetFromUrl(
      "https://res.cloudinary.com/demo/image/upload/v1690000001/priyo-shop/media/hero.jpg",
    );
    assert.ok(simple, "a plain versioned URL parses");
    assert.strictEqual(simple.providerId, "priyo-shop/media/hero");
    assert.strictEqual(simple.folder, "priyo-shop/media");
    assert.strictEqual(simple.mimeType, "image/jpeg");
    assert.strictEqual(simple.provider, "CLOUDINARY");
    assert.strictEqual(simple.originalUrl, "https://res.cloudinary.com/demo/image/upload/v1690000001/priyo-shop/media/hero.jpg");

    const transformed = cloudinaryAssetFromUrl(
      "https://res.cloudinary.com/demo/image/upload/w_800,h_600,c_fill/v1/priyo-shop/products/p1/shawl.webp",
    );
    assert.ok(transformed);
    assert.strictEqual(transformed.providerId, "priyo-shop/products/p1/shawl", "transformations and version are dropped");
    assert.strictEqual(transformed.folder, "priyo-shop/products/p1");
    assert.strictEqual(transformed.mimeType, "image/webp");

    const noVersion = cloudinaryAssetFromUrl("https://res.cloudinary.com/demo/image/upload/priyo-shop/categories/c.png");
    assert.strictEqual(noVersion?.providerId, "priyo-shop/categories/c");

    const noExtension = cloudinaryAssetFromUrl("https://res.cloudinary.com/demo/image/upload/v2/priyo-shop/media/x");
    assert.strictEqual(noExtension?.providerId, "priyo-shop/media/x");
    assert.strictEqual(noExtension?.mimeType, null);
    console.log("  ✅ PASS: 1. version/transformations dropped; folder and mime derived from the path");
  }

  // 2. Anything that is not an https Cloudinary image delivery URL is skipped.
  {
    for (const url of [
      "/storefront/slides/slide-1.svg",
      "https://example.com/a.jpg",
      "http://res.cloudinary.com/demo/image/upload/v1/a.jpg",
      "https://res.cloudinary.com/demo/raw/upload/v1/a.pdf",
      "https://res.cloudinary.com/demo/image/upload/",
      "not a url",
      "",
    ]) {
      assert.strictEqual(cloudinaryAssetFromUrl(url), null, `must be skipped: ${url}`);
    }
    console.log("  ✅ PASS: 2. site paths, other hosts, http and non-image deliveries are skipped");
  }

  // 3. Planning dedupes, counts skips, and is idempotent.
  {
    const hero = "https://res.cloudinary.com/demo/image/upload/v1/priyo-shop/media/hero.jpg";
    const category = "https://res.cloudinary.com/demo/image/upload/v1/priyo-shop/categories/c.jpg";
    const used = [hero, `${hero} `, "/storefront/slides/slide-1.svg", "https://example.com/x.jpg", "", category];

    const first = planSyncAssets(used, []);
    assert.strictEqual(first.created.length, 2, "two new assets: hero + category");
    assert.strictEqual(first.skippedExisting, 1, "the trimmed duplicate collapses onto the first");
    assert.strictEqual(first.skippedOther, 2, "the slide path and the foreign host are skipped");
    assert.deepStrictEqual(
      first.created.map((draft) => draft.providerId).sort(),
      ["priyo-shop/categories/c", "priyo-shop/media/hero"],
    );

    const second = planSyncAssets(used, first.created.map((draft) => draft.providerId));
    assert.strictEqual(second.created.length, 0, "re-running the sync must create nothing");
    assert.strictEqual(second.skippedExisting, 3, "everything Cloudinary is already registered");
    assert.strictEqual(second.skippedOther, 2);
    console.log("  ✅ PASS: 3. duplicates collapse and a re-run creates nothing (idempotent)");
  }

  // 4. Wiring: the action is admin-guarded, reuses the shared upload pipeline, scans the site areas.
  {
    const actions = readFileSync(path.join(process.cwd(), "src", "app", "actions", "admin", "mediaActions.ts"), "utf8");
    assert.ok(actions.includes('const CATEGORY_UPLOAD_FOLDER = "priyo-shop/categories"'), "category uploads use their own folder");

    const categoryStart = actions.indexOf("export async function uploadCategoryImageAction");
    const syncStart = actions.indexOf("export async function syncSiteImagesAction");
    assert.ok(categoryStart > 0 && syncStart > categoryStart, "both new actions exist");
    const categoryAction = actions.slice(categoryStart, syncStart);
    assert.ok(/requireRole\(\["ADMIN", "SUPER_ADMIN"\]\)/.test(categoryAction), "category upload requires an admin");
    assert.ok(/uploadMedia\(\{/.test(categoryAction), "category upload registers through the shared media layer");

    const syncAction = actions.slice(
      syncStart,
      actions.indexOf("export async function", syncStart + 1) === -1
        ? undefined
        : actions.indexOf("export async function", syncStart + 1),
    );
    assert.ok(/requireRole\(\["ADMIN", "SUPER_ADMIN"\]\)/.test(syncAction), "sync requires an admin");
    assert.ok(/revalidatePath\("\/admin\/media"\)/.test(syncAction), "sync refreshes the media page");
    assert.ok(/HERO_SLIDES_KEY/.test(syncAction) && /HERO_POSTER_KEY/.test(syncAction), "sync scans slider and poster");
    assert.ok(/productImage|productVariant|category/.test(syncAction), "sync scans products, variants and categories");
    assert.ok(!/mediaAsset\.delete/.test(syncAction), "sync never deletes");
    console.log("  ✅ PASS: 4. actions are guarded, share the pipeline, scan every area, never delete");
  }
}
