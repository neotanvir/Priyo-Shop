import assert from "node:assert";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { CATEGORY_SLUGS } from "./constants";
import {
  DEFAULT_CATEGORY_IMAGE,
  buildStorefrontCategories,
  fallbackStorefrontCategories,
} from "./categoryCatalog";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [full] : [];
  });
}

/** Every category the admin adds must appear on the storefront (homepage, listing, filters, sitemap). */
export function runCategoryCatalogTests() {
  console.log("=== STOREFRONT CATEGORIES (ADMIN-DRIVEN) TESTS ===");

  // 1. A category added in the dashboard shows up with its own name, description and image.
  {
    const cards = buildStorefrontCategories([
      { slug: CATEGORY_SLUGS.KASHMIRI, name: "Kashmiri Shawls", description: null, imageUrl: null, productCount: 5 },
      { slug: CATEGORY_SLUGS.WOOL_WINTER, name: "Wool & Winter Shawls", description: "x", imageUrl: null, productCount: 3 },
      {
        slug: "kushika-shawl",
        name: "  কুশিকাটা শাল ",
        description: " হাতে বোনা ",
        imageUrl: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg",
        productCount: 0,
      },
    ]);
    assert.strictEqual(cards.length, 3, "all three categories are shown");
    assert.deepStrictEqual(cards.map((card) => card.slug), [CATEGORY_SLUGS.KASHMIRI, CATEGORY_SLUGS.WOOL_WINTER, "kushika-shawl"]);
    const added = cards[2];
    assert.strictEqual(added.name, "কুশিকাটা শাল");
    assert.strictEqual(added.description, "হাতে বোনা");
    assert.strictEqual(added.image, "https://res.cloudinary.com/demo/image/upload/v1/a.jpg");
    assert.strictEqual(added.nameEn, "");
    assert.strictEqual(added.productCount, 0, "an empty category is still shown");
    console.log("  ✅ PASS: 1. every admin-added category is listed with its own details");
  }

  // 2. The two original categories keep their curated Bengali copy and artwork.
  {
    const [kashmiri] = buildStorefrontCategories([
      { slug: CATEGORY_SLUGS.KASHMIRI, name: "Kashmiri Shawls", description: null, imageUrl: null, productCount: 1 },
    ]);
    assert.strictEqual(kashmiri.name, "কাশ্মিরি শাল");
    assert.strictEqual(kashmiri.nameEn, "Kashmiri Shawls");
    assert.ok(kashmiri.image.startsWith("/storefront/"));
    console.log("  ✅ PASS: 2. curated Bengali copy is kept for the original categories");
  }

  // 3. Missing or unsafe images fall back to the default artwork.
  {
    const [none, unsafe] = buildStorefrontCategories([
      { slug: "a", name: "A", description: null, imageUrl: null, productCount: 0 },
      { slug: "b", name: "B", description: null, imageUrl: "javascript:alert(1)", productCount: 0 },
    ]);
    assert.strictEqual(none.image, DEFAULT_CATEGORY_IMAGE);
    assert.strictEqual(unsafe.image, DEFAULT_CATEGORY_IMAGE);
    console.log("  ✅ PASS: 3. missing/unsafe category images use the default artwork");
  }

  // 4. Without a database the original two still render (local/CI builds).
  {
    const fallback = fallbackStorefrontCategories();
    assert.deepStrictEqual(fallback.map((card) => card.slug), [CATEGORY_SLUGS.KASHMIRI, CATEGORY_SLUGS.WOOL_WINTER]);
    assert.ok(fallback.every((card) => card.productCount === null));
    console.log("  ✅ PASS: 4. fallback keeps the two original categories");
  }

  // 5. No page or component may use the hard-coded list again (that hid admin-added categories).
  {
    const offenders = sourceFiles(path.join(process.cwd(), "src"))
      .filter((file) => !/categoryCatalog\.ts$|constants\.ts$/.test(file))
      .filter((file) => /PRIMARY_CATEGORIES/.test(readFileSync(file, "utf8")))
      .map((file) => path.relative(process.cwd(), file));
    assert.deepStrictEqual(offenders, [], `hard-coded category list still used in: ${offenders.join(", ")}`);
    const category = readFileSync(path.join(process.cwd(), "src", "app", "categories", "[slug]", "page.tsx"), "utf8");
    assert.ok(/getStorefrontCategoryBySlug/.test(category), "category pages must resolve any admin-added category");
    console.log("  ✅ PASS: 5. pages read categories from the database, not the fixed list");
  }

  // 6. A category with 0 products shows no "0 products" count line (the card itself stays).
  {
    const cards = readFileSync(
      path.join(process.cwd(), "src", "components", "storefront", "CategoryCards.tsx"),
      "utf8",
    );
    assert.match(
      cards,
      /typeof count === "number" && count > 0/,
      "the count line must render only when the count is greater than 0",
    );
    assert.match(cards, /tr\("\{0\}টি পণ্য"/, "the count must keep using the translated pattern when shown");
    console.log("  ✅ PASS: 6. category cards hide the product count when a category has 0 products");
  }
}
