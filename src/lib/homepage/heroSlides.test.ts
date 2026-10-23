import assert from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  DEFAULT_HERO_SLIDES,
  MAX_HERO_SLIDES,
  isSafeImageUrl,
  isSafeLinkUrl,
  normalizeStoredHeroSlides,
  validateHeroSlides,
} from "./heroSlides";

const CLOUD = "https://res.cloudinary.com/demo/image/upload/v1/priyo-shop/media/a.jpg";

/** Homepage slider: input validation, lenient reads, and the homepage/admin wiring. */
export function runHeroSlidesTests() {
  console.log("=== HOMEPAGE SLIDER (ADMIN-MANAGED) TESTS ===");

  // 1. URL safety: https and site paths only.
  {
    assert.ok(isSafeImageUrl(CLOUD));
    assert.ok(isSafeImageUrl("/storefront/hero.jpg"));
    for (const bad of ["", "javascript:alert(1)", "data:image/png;base64,AAAA", "http://example.com/a.jpg", "//evil.example/a.jpg", "ftp://x/y"]) {
      assert.ok(!isSafeImageUrl(bad), `must reject ${bad}`);
    }
    assert.ok(isSafeLinkUrl("/collections/under-500") && isSafeLinkUrl("https://priyo-shop.xyz/products"));
    assert.ok(!isSafeLinkUrl("javascript:void(0)"));
    console.log("  ✅ PASS: 1. only https URLs and site paths are accepted");
  }

  // 2. Saving: trims, defaults the alt text, keeps order, optional link.
  {
    const result = validateHeroSlides([
      { id: "a", imageUrl: `  ${CLOUD} `, alt: "  Winter sale ", linkUrl: " /products " },
      { id: "b", imageUrl: "/x.jpg", alt: "", linkUrl: "" },
    ]);
    assert.ok(result.ok);
    if (result.ok) {
      assert.deepStrictEqual(result.slides.map((slide) => slide.id), ["a", "b"]);
      assert.strictEqual(result.slides[0].alt, "Winter sale");
      assert.strictEqual(result.slides[0].linkUrl, "/products");
      assert.strictEqual(result.slides[1].alt, "প্রিয় শপ");
      assert.strictEqual(result.slides[1].linkUrl, undefined);
    }
    assert.ok(validateHeroSlides([]).ok, "an empty list is valid (falls back to the standard banner)");
    console.log("  ✅ PASS: 2. valid slides are normalised and ordered; empty list is allowed");
  }

  // 3. Saving rejects bad input with a message naming the slide.
  {
    const noImage = validateHeroSlides([{ imageUrl: "" }]);
    assert.ok(!noImage.ok && /Slide 1/.test(noImage.error));
    const badImage = validateHeroSlides([{ imageUrl: CLOUD }, { imageUrl: "javascript:alert(1)" }]);
    assert.ok(!badImage.ok && /Slide 2/.test(badImage.error));
    const badLink = validateHeroSlides([{ imageUrl: CLOUD, linkUrl: "javascript:alert(1)" }]);
    assert.ok(!badLink.ok && /link/.test(badLink.error));
    const tooMany = validateHeroSlides(Array.from({ length: MAX_HERO_SLIDES + 1 }, () => ({ imageUrl: CLOUD })));
    assert.ok(!tooMany.ok && /at most/.test(tooMany.error));
    console.log("  ✅ PASS: 3. missing/unsafe images or links and too many slides are rejected");
  }

  // 4. Reading stored data never breaks the homepage: bad rows are dropped, list is capped.
  {
    assert.deepStrictEqual(normalizeStoredHeroSlides(null), []);
    assert.deepStrictEqual(normalizeStoredHeroSlides({ slides: "nope" }), []);
    const stored = normalizeStoredHeroSlides({
      slides: [{ id: "ok", imageUrl: CLOUD, alt: "A" }, { imageUrl: "javascript:x" }, null, 7, { imageUrl: "/y.jpg" }],
    });
    assert.deepStrictEqual(stored.map((slide) => slide.imageUrl), [CLOUD, "/y.jpg"]);
    const many = normalizeStoredHeroSlides({ slides: Array.from({ length: 30 }, () => ({ imageUrl: CLOUD })) });
    assert.strictEqual(many.length, MAX_HERO_SLIDES);
    console.log("  ✅ PASS: 4. stored slides are read leniently and capped");
  }

  // 4b. The placeholder slides are valid, exist on disk, and fit the slide limit.
  {
    const result = validateHeroSlides(DEFAULT_HERO_SLIDES);
    assert.ok(result.ok && result.slides.length === DEFAULT_HERO_SLIDES.length);
    assert.ok(DEFAULT_HERO_SLIDES.length >= 2 && DEFAULT_HERO_SLIDES.length <= MAX_HERO_SLIDES);
    for (const slide of DEFAULT_HERO_SLIDES) {
      assert.ok(readFileSync(path.join(process.cwd(), "public", slide.imageUrl)).length > 0, slide.imageUrl + " must exist");
    }
    const store = readFileSync(path.join(process.cwd(), "src", "lib", "homepage", "heroSlidesStore.ts"), "utf8");
    assert.ok(/if \(!setting\) return DEFAULT_HERO_SLIDES/.test(store), "never-saved slider must use the placeholders");

    // The slides render in a ~16:9 frame (phones, beside the poster) and are cropped
    // top/bottom in the 16:6 frame (sm+ without the poster), so every text element and
    // the pill must sit in the safe area: 12% side margins and the middle 600px band.
    for (const slide of DEFAULT_HERO_SLIDES) {
      const svg = readFileSync(path.join(process.cwd(), "public", slide.imageUrl), "utf8");
      assert.ok(svg.includes('viewBox="0 0 1600 900"'), slide.imageUrl + " must be drawn at 1600x900");
      for (const [, attrs, content] of svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)) {
        const num = (name: string) => Number((attrs.match(new RegExp('\\b' + name + '="(\\d+)"')) ?? [])[1]);
        const x = num("x");
        const y = num("y");
        const size = num("font-size");
        const glyphs = Array.from(content.replace(/[\u0981-\u0983\u09BC\u09BE-\u09CD]/g, ""));
        const width = (glyphs.filter((ch) => ch !== " ").length * 0.62 + glyphs.filter((ch) => ch === " ").length * 0.35) * size;
        const left = attrs.includes('text-anchor="middle"') ? x - width / 2 : x;
        assert.ok(left >= 192, `${slide.imageUrl} text "${content.slice(0, 12)}" starts at x=${Math.round(left)}, inside the 12% left margin?`);
        assert.ok(left + width <= 1408, `${slide.imageUrl} text "${content.slice(0, 12)}" may cross the 12% right margin`);
        assert.ok(y - size >= 150, `${slide.imageUrl} text "${content.slice(0, 12)}" may be cut by the 16:6 top crop`);
        assert.ok(y <= 750, `${slide.imageUrl} text "${content.slice(0, 12)}" may be cut by the 16:6 bottom crop`);
      }
      for (const [, x, y, w, h] of svg.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" rx="32"/g)) {
        assert.ok(Number(x) >= 192 && Number(x) + Number(w) <= 1408, `${slide.imageUrl} pill must stay inside the side margins`);
        assert.ok(Number(y) >= 150 && Number(y) + Number(h) <= 750, `${slide.imageUrl} pill must survive the 16:6 vertical crop`);
      }
    }
    console.log("  ✅ PASS: 4b. placeholder slides are valid, present, 1600x900, text inside the safe area");
  }

  // 5. Wiring: homepage uses the slider with a safe fallback; admin has a page, a link and a guarded action.
  {
    const read = (...parts: string[]) => readFileSync(path.join(process.cwd(), ...parts), "utf8");
    const home = read("src", "app", "page.tsx");
    assert.ok(/<HeroSlider slides=\{heroSlides\}/.test(home));
    assert.ok(/getHeroSlides\(\)\.catch\(\(\) => \[\]\)/.test(home), "a slider read failure must not break the homepage");

    const slider = read("src", "components", "storefront", "HeroSlider.tsx");
    assert.ok(/[sS]lides\.length === 0\) return <HeroBanner/.test(slider), "no slides -> standard banner");
    assert.ok(/unoptimized/.test(slider) && /priority=\{index === 0\}/.test(slider), "first image eager, all unoptimized");

    const controls = read("src", "components", "storefront", "HeroSliderControls.tsx");
    assert.ok(/prefers-reduced-motion/.test(controls) && /document\.hidden/.test(controls), "autoplay respects reduced motion and hidden tabs");

    const actions = read("src", "app", "actions", "admin", "settingsActions.ts");
    const start = actions.indexOf("export async function updateHeroSlidesAction");
    assert.ok(start > 0 && /requireRole\(\["ADMIN", "SUPER_ADMIN"\]\)/.test(actions.slice(start)), "saving requires an admin");
    assert.ok(/revalidatePath\("\/"\)/.test(actions.slice(start)), "saving refreshes the homepage");

    assert.ok(/homepage-slider/.test(read("src", "app", "admin", "settings", "page.tsx")), "settings page links to the slider page");
    console.log("  ✅ PASS: 5. homepage fallback, accessible autoplay, admin-only save, settings link");
  }
}
