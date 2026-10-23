import assert from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import { normalizeStoredHeroPoster, validateHeroPoster } from "./heroPoster";

const CLOUD = "https://res.cloudinary.com/demo/image/upload/v1/priyo-shop/media/p.jpg";

/** Homepage offer poster (beside the slider): validation, lenient reads, and the wiring. */
export function runHeroPosterTests() {
  console.log("=== HOMEPAGE OFFER POSTER TESTS ===");

  // 1. URL safety: https and site paths only (image and link).
  {
    const ok = validateHeroPoster({ enabled: true, side: "right", imageUrl: CLOUD, linkUrl: "/products" });
    assert.ok(ok.ok && ok.poster.imageUrl === CLOUD && ok.poster.linkUrl === "/products");
    assert.ok(validateHeroPoster({ enabled: true, side: "left", imageUrl: "/storefront/slides/slide-2.svg" }).ok);
    for (const bad of ["javascript:alert(1)", "data:image/png;base64,AAAA", "http://example.com/p.jpg", "//evil.example/p.jpg", ""]) {
      const result = validateHeroPoster({ enabled: true, side: "right", imageUrl: bad });
      assert.ok(!result.ok, `must reject image ${bad}`);
    }
    const badLink = validateHeroPoster({ enabled: true, side: "right", imageUrl: CLOUD, linkUrl: "javascript:void(0)" });
    assert.ok(!badLink.ok && /link/.test(badLink.error));
    console.log("  ✅ PASS: 1. only https URLs and site paths are accepted");
  }

  // 2. Side must be exactly left or right; an enabled poster needs an image.
  {
    assert.ok(validateHeroPoster({ enabled: true, side: "left", imageUrl: CLOUD }).ok);
    for (const side of ["up", "", undefined, "RIGHT", 1]) {
      const result = validateHeroPoster({ enabled: true, side, imageUrl: CLOUD });
      assert.ok(!result.ok && /side/.test(result.error), `must reject side ${String(side)}`);
    }
    const noImage = validateHeroPoster({ enabled: true, side: "right", imageUrl: "" });
    assert.ok(!noImage.ok && /image/i.test(noImage.error), "an enabled poster requires an image");
    // A disabled poster may be saved without an image (that simply turns it off).
    const off = validateHeroPoster({ enabled: false, side: "right", imageUrl: "" });
    assert.ok(off.ok && off.poster.enabled === false && off.poster.imageUrl === "");
    console.log("  ✅ PASS: 2. side is validated and an enabled poster needs an image");
  }

  // 3. Saving trims and defaults the alt text; the optional link is kept only when set.
  {
    const result = validateHeroPoster({ enabled: true, side: "right", imageUrl: `  ${CLOUD} `, alt: "  Winter offer ", linkUrl: " " });
    assert.ok(result.ok);
    if (result.ok) {
      assert.strictEqual(result.poster.imageUrl, CLOUD);
      assert.strictEqual(result.poster.alt, "Winter offer");
      assert.strictEqual(result.poster.linkUrl, undefined);
    }
    const noAlt = validateHeroPoster({ enabled: true, side: "right", imageUrl: CLOUD, alt: "" });
    assert.ok(noAlt.ok);
    if (noAlt.ok) assert.strictEqual(noAlt.poster.alt, "প্রিয় শপ অফার");
    console.log("  ✅ PASS: 3. input is trimmed and the alt text defaults");
  }

  // 4. Reading stored data never changes the homepage: anything unusable means "no poster".
  {
    assert.strictEqual(normalizeStoredHeroPoster(null), null);
    assert.strictEqual(normalizeStoredHeroPoster("poster"), null);
    assert.strictEqual(normalizeStoredHeroPoster([]), null);
    assert.strictEqual(normalizeStoredHeroPoster({ enabled: "yes", side: "right", imageUrl: CLOUD }), null);
    assert.strictEqual(normalizeStoredHeroPoster({ enabled: true, side: "middle", imageUrl: CLOUD }), null);
    assert.strictEqual(normalizeStoredHeroPoster({ enabled: true, side: "right", imageUrl: "javascript:x" }), null);
    // Enabled but imageless, or plainly disabled: no poster either way.
    assert.strictEqual(normalizeStoredHeroPoster({ enabled: true, side: "right", imageUrl: "" }), null);
    assert.strictEqual(normalizeStoredHeroPoster({ enabled: false, side: "right", imageUrl: CLOUD }), null);
    const good = normalizeStoredHeroPoster({ enabled: true, side: "left", imageUrl: CLOUD, alt: "Offer" });
    assert.ok(good && good.side === "left" && good.imageUrl === CLOUD);
    console.log("  ✅ PASS: 4. stored posters are read leniently; bad data means no poster");
  }

  // 5. Wiring: default is no poster, the homepage falls back safely, the poster image is
  //    unoptimized and lazy, and saving requires an admin.
  {
    const read = (...parts: string[]) => readFileSync(path.join(process.cwd(), ...parts), "utf8");

    const store = read("src", "lib", "homepage", "heroPosterStore.ts");
    assert.ok(/if \(!setting\) return null/.test(store), "never-saved poster must read as none");

    const home = read("src", "app", "page.tsx");
    assert.ok(/getHeroPoster\(\)\.catch\(\(\) => null\)/.test(home), "a poster read failure must not break the homepage");
    assert.ok(/<HeroSlider slides=\{heroSlides\} poster=\{heroPoster\}/.test(home));

    const slider = read("src", "components", "storefront", "HeroSlider.tsx");
    assert.ok(slider.includes('loading="lazy"') && /sizes="\(min-width: 1024px\) 33vw, 100vw"/.test(slider), "poster image is lazy");
    assert.ok(/unoptimized/.test(slider) && /priority=\{index === 0\}/.test(slider), "poster unoptimized, first slide still eager");

    const actions = read("src", "app", "actions", "admin", "settingsActions.ts");
    const start = actions.indexOf("export async function updateHeroPosterAction");
    assert.ok(start > 0, "the poster action exists");
    const actionBody = actions.slice(start);
    assert.ok(/requireRole\(\["ADMIN", "SUPER_ADMIN"\]\)/.test(actionBody), "saving requires an admin");
    assert.ok(/revalidatePath\("\/"\)/.test(actionBody), "saving refreshes the homepage");
    assert.ok(/HERO_POSTER_UPDATED/.test(actionBody), "saves are audited");

    assert.ok(/HeroPosterForm/.test(read("src", "app", "admin", "settings", "homepage-slider", "page.tsx")), "the admin page has the poster form");
    console.log("  ✅ PASS: 5. safe default, homepage fallback, lazy unoptimized image, admin-only save");
  }
}
