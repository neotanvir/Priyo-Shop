import assert from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  PRIMARY_NAV_INLINE_COUNT,
  buildFooterShopLinks,
  buildPrimaryNavLinks,
  splitPrimaryNavLinks,
} from "./navigation";

/** The header menu and footer list every category the admin added, not a fixed pair. */
export function runNavigationTests() {
  console.log("=== HEADER MENU & FOOTER CATEGORY LINKS TESTS ===");

  const categories = [
    { slug: "kashmiri-shawls", name: "কাশ্মিরি শাল" },
    { slug: "wool-winter-shawls", name: "উল ও শীতের শাল" },
    { slug: "kushika-shawl", name: "কুশিকাটা শাল" },
  ];

  // 1. Menu: fixed entries around the categories, in the admin's order.
  {
    const links = buildPrimaryNavLinks(categories);
    assert.deepStrictEqual(
      links.map((link) => link.href),
      ["/", "/products", "/categories/kashmiri-shawls", "/categories/wool-winter-shawls", "/categories/kushika-shawl", "/collections/under-500", "/search"],
    );
    assert.strictEqual(links[3].label, "উল/শীতের শাল", "the curated short menu label is kept");
    assert.strictEqual(links[4].label, "কুশিকাটা শাল", "an admin-added category uses its own name");
    console.log("  ✅ PASS: 1. the menu lists every category between 'all shawls' and the collections");
  }

  // 2. Footer: same categories, full names.
  {
    const links = buildFooterShopLinks(categories);
    assert.deepStrictEqual(links.map((link) => link.label), ["সব শাল", "কাশ্মিরি শাল", "উল ও শীতের শাল", "কুশিকাটা শাল", "৫০০ টাকার নিচে"]);
    console.log("  ✅ PASS: 2. the footer lists every category");
  }

  // 3. No categories (empty database) still gives a working menu.
  {
    assert.deepStrictEqual(buildPrimaryNavLinks([]).map((link) => link.href), ["/", "/products", "/collections/under-500", "/search"]);
    console.log("  ✅ PASS: 3. with no categories the menu still renders");
  }

  // 4. The layout feeds the frame from the database, and neither component hard-codes a category.
  {
    const read = (...parts: string[]) => readFileSync(path.join(process.cwd(), "src", ...parts), "utf8");
    assert.ok(/getNavigationCategories\(\)/.test(read("app", "layout.tsx")));
    assert.ok(/categories=\{categories\}/.test(read("components", "layout", "StorefrontFrame.tsx")));
    assert.ok(!/CATEGORY_SLUGS/.test(read("components", "layout", "SiteFooter.tsx")), "footer must not hard-code categories");
    assert.ok(!/CATEGORY_SLUGS\.(KASHMIRI|WOOL_WINTER)/.test(read("components", "layout", "NavBar.tsx")), "menu must not hard-code categories");
    console.log("  ✅ PASS: 4. layout supplies the categories; components do not hard-code them");
  }

  // 5. Desktop split: first N links inline, the rest behind "আরও"; fewer than N = no disclosure.
  {
    const many = buildPrimaryNavLinks(
      Array.from({ length: 10 }, (_, i) => ({ slug: `c-${i}`, name: `ক্যাটাগরি ${i}` })),
    );
    assert.strictEqual(many.length, 14, "2 fixed + 10 categories + 2 fixed");
    const split = splitPrimaryNavLinks(many);
    assert.strictEqual(split.inline.length, PRIMARY_NAV_INLINE_COUNT);
    assert.deepStrictEqual(
      split.inline.map((link) => link.href),
      ["/", "/products", "/categories/c-0", "/categories/c-1", "/categories/c-2", "/categories/c-3"],
    );
    assert.strictEqual(split.overflow.length, 8, "remaining categories + under-500 + search");
    assert.strictEqual(split.overflow[split.overflow.length - 1].href, "/search");

    const few = splitPrimaryNavLinks(buildPrimaryNavLinks([]));
    assert.strictEqual(few.inline.length, 4);
    assert.deepStrictEqual(few.overflow, [], "with fewer links than N there is no More disclosure at all");
    console.log("  ✅ PASS: 5. first N inline / rest behind 'আরও'; fewer than N links means no disclosure");
  }

  // 6. The bar itself: no sideways scrolling anywhere, both menus are disclosed, not stacked.
  {
    const navBar = readFileSync(path.join(process.cwd(), "src", "components", "layout", "NavBar.tsx"), "utf8");
    assert.ok(!/overflow-x-auto/.test(navBar), "the horizontal scroller is gone");
    assert.ok(/tr\("আরও"\)/.test(navBar) && /aria-expanded=\{moreOpen\}/.test(navBar), "desktop 'আরও' disclosure is translated and expanded-state aware");
    assert.ok(/tr\("ক্যাটাগরি"\)/.test(navBar) && /aria-expanded=\{panelOpen\}/.test(navBar), "phone 'ক্যাটাগরি' button is translated and expanded-state aware");
    assert.ok(/min-h-11/.test(navBar), "panel tap targets are at least 44px tall");
    assert.ok(/"Escape"/.test(navBar), "Escape closes the open menu");
    console.log("  ✅ PASS: 6. no horizontal scroll; both menus translate, expose expanded state and close on Escape");
  }

  // 7. Category tree active: broad categories first in menu, followed by "সব শাল"; footer broad categories + সব শাল + under-500.
  {
    const broad = [
      { slug: "winter-shawls", name: "শীতের শাল", hasTree: true },
      { slug: "cotton-lightweight-shawls", name: "সুতি ও হালকা শাল", hasTree: true },
    ];
    const menuLinks = buildPrimaryNavLinks(broad);
    assert.deepStrictEqual(
      menuLinks.map((l) => l.href),
      ["/", "/categories/winter-shawls", "/categories/cotton-lightweight-shawls", "/products", "/collections/under-500", "/search"],
      "with a tree: Home -> broad categories -> all shawls -> under-500 -> search",
    );
    const footerLinks = buildFooterShopLinks(broad);
    assert.deepStrictEqual(
      footerLinks.map((l) => l.label),
      ["শীতের শাল", "সুতি ও হালকা শাল", "সব শাল", "৫০০ টাকার নিচে"],
      "footer with a tree: broad categories -> all shawls -> under-500",
    );
    console.log("  ✅ PASS: 7. category tree orders broad categories before 'all shawls' in menu and footer");
  }
}
