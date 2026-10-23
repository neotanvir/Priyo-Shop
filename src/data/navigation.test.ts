import assert from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import { buildFooterShopLinks, buildPrimaryNavLinks } from "./navigation";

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
}
