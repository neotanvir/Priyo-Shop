import assert from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import { liveSlug, slugify } from "@/lib/admin/products";
import { buildStorefrontCategories } from "./categoryCatalog";

/**
 * A category named in Bengali got an empty slug (slugify drops non-ASCII letters), which gave it
 * no page and a broken "/categories/" link on the storefront.
 */
export function runCategorySlugTests() {
  console.log("=== CATEGORY SLUG (BENGALI NAME) TESTS ===");

  // 1. Why it happened: a Bengali-only text has no ASCII letters left.
  {
    assert.strictEqual(slugify("কুশিকাটা শাল"), "");
    assert.strictEqual(slugify("Kushikata Shawl"), "kushikata-shawl");
    console.log("  ✅ PASS: 1. slugify() turns a Bengali-only text into an empty string");
  }

  // 2. The storefront never renders a category without a slug.
  {
    const cards = buildStorefrontCategories([
      { slug: "", name: "কুশিকাটা শাল", description: null, imageUrl: null, productCount: 1 },
      { slug: "  ", name: "খালি", description: null, imageUrl: null, productCount: 0 },
      { slug: "kushikata-shawl", name: "কুশিকাটা শাল", description: null, imageUrl: null, productCount: 1 },
    ]);
    assert.deepStrictEqual(cards.map((card) => card.slug), ["kushikata-shawl"]);
    console.log("  ✅ PASS: 2. categories with an empty slug are not shown");
  }

  // 3. The admin cannot save such a slug: the actions and the form both refuse it.
  {
    const actions = readFileSync(path.join(process.cwd(), "src", "app", "actions", "admin", "catalogActions.ts"), "utf8");
    const start = actions.indexOf("export async function createCategoryAction");
    const end = actions.indexOf("// Brand Actions");
    assert.ok(/if \(!slug\) return \{ success: false as const/.test(actions.slice(start, end)), "create must refuse an empty slug");
    const update = actions.slice(actions.indexOf("export async function updateCategoryAction"));
    assert.ok(/if \(input\.slug\?\.trim\(\) && !requestedSlug\) return \{ success: false as const/.test(update), "update must refuse an empty slug");
    assert.ok(/const slug = requestedSlug \|\| undefined;/.test(update), "a rename must never overwrite the slug with an empty one");
    const form = readFileSync(path.join(process.cwd(), "src", "components", "admin", "categories", "CategoriesManager.tsx"), "utf8");
    assert.ok(/!slugify\(draft\.slug\)/.test(form), "the category form must check the slug has English letters or numbers");
    console.log("  ✅ PASS: 3. admin actions and form refuse a slug with no English letters or numbers");
  }

  // 4. The slug field shapes the slug live while typing (admin UX — QA T-009).
  {
    assert.strictEqual(liveSlug("kashmiri shawl"), "kashmiri-shawl");
    assert.strictEqual(liveSlug("Kashmiri  Shawl "), "kashmiri-shawl-", "a run of separators is one dash; a trailing dash is kept while typing");
    assert.strictEqual(slugify("Kashmiri  Shawl "), "kashmiri-shawl", "slugify still trims for the saved value");
    assert.strictEqual(liveSlug("a_b"), "a-b");
    assert.strictEqual(liveSlug("কাশ্মিরি শাল"), "-", "Bengali-only text collapses to a single dash live (empty after slugify)");

    const category = readFileSync(path.join(process.cwd(), "src", "components", "admin", "categories", "CategoriesManager.tsx"), "utf8");
    assert.ok(/patch\(\{ slug: liveSlug\(slug\) \}\)/.test(category), "the slug field normalises every keystroke");
    assert.ok(/slug: liveSlug\(name\)/.test(category), "the auto-fill from the name uses the live shaper too");
    assert.ok(/!slugify\(draft\.slug\)/.test(category), "the 'English letters or numbers' error is unchanged");
    const product = readFileSync(path.join(process.cwd(), "src", "components", "admin", "products", "ProductForm.tsx"), "utf8");
    assert.ok(/slug: liveSlug\(name\)/.test(product) && /liveSlug\(slug\)/.test(product), "the product form uses the same live shaper (same pattern)");
    console.log("  ✅ PASS: 4. category and product slug fields shape the slug live; save-time trimming unchanged");
  }
}
