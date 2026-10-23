import assert from "node:assert";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { CATEGORY_SLUGS } from "./constants";
import {
  DEFAULT_CATEGORY_IMAGE,
  buildStorefrontCategories,
  buildStorefrontCategoryTree,
  fallbackStorefrontCategories,
  hasCategoryTree,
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

  // 7. No tree: safe fallback where all categories behave as before.
  {
    const flat = buildStorefrontCategories([
      { id: "1", slug: "kashmiri", name: "কাশ্মিরি শাল", description: null, imageUrl: null, productCount: 5, parentId: null },
      { id: "2", slug: "wool", name: "উল শাল", description: null, imageUrl: null, productCount: 3, parentId: null },
    ]);
    assert.strictEqual(hasCategoryTree(flat), false, "no tree detected when all parentId are null");
    const result = buildStorefrontCategoryTree(flat);
    assert.strictEqual(result.hasTree, false);
    assert.strictEqual(result.children.length, 2, "cards show all categories when no tree");
    assert.strictEqual(result.topLevel.length, 2, "menu shows all categories when no tree");
    console.log("  ✅ PASS: 7. no tree = safe fallback where cards and menu show all categories");
  }

  // 8. Tree: broad categories in menu, child categories on homepage cards (including empty ones).
  {
    const treeCategories = buildStorefrontCategories([
      { id: "broad-1", slug: "winter-shawls", name: "শীতের শাল", description: null, imageUrl: null, productCount: 0, parentId: null },
      { id: "broad-2", slug: "cotton-shawls", name: "সুতি শাল", description: null, imageUrl: null, productCount: 0, parentId: null },
      { id: "child-1", slug: "kashmiri", name: "কাশ্মিরি শাল", description: null, imageUrl: null, productCount: 5, parentId: "broad-1" },
      { id: "child-2", slug: "wool", name: "উল শাল", description: null, imageUrl: null, productCount: 0, parentId: "broad-1" },
      { id: "child-3", slug: "handloom-cotton", name: "তাঁত সুতি", description: null, imageUrl: null, productCount: 2, parentId: "broad-2" },
    ]);
    assert.strictEqual(hasCategoryTree(treeCategories), true, "tree detected when child categories exist");
    const tree = buildStorefrontCategoryTree(treeCategories);
    assert.strictEqual(tree.hasTree, true);
    assert.deepStrictEqual(tree.topLevel.map((c) => c.slug), ["winter-shawls", "cotton-shawls"], "top-level contains only broad categories");
    assert.deepStrictEqual(tree.children.map((c) => c.slug), ["kashmiri", "wool", "handloom-cotton"], "homepage cards contain only specific categories");
    assert.ok(tree.children.some((c) => c.slug === "wool" && c.productCount === 0), "empty child categories are included");
    console.log("  ✅ PASS: 8. tree separates broad top-level categories and specific child categories (including empty ones)");
  }

  // 9. Counts: broad categories roll up children's counts without double counting.
  {
    const treeCategories = buildStorefrontCategories([
      { id: "b1", slug: "winter-shawls", name: "শীতের শাল", description: null, imageUrl: null, productCount: 2, parentId: null },
      { id: "c1", slug: "kashmiri", name: "কাশ্মিরি", description: null, imageUrl: null, productCount: 4, parentId: "b1" },
      { id: "c2", slug: "wool", name: "উল", description: null, imageUrl: null, productCount: 6, parentId: "b1" },
    ]);
    const tree = buildStorefrontCategoryTree(treeCategories);
    const winter = tree.topLevel.find((c) => c.slug === "winter-shawls");
    assert.ok(winter, "winter broad category found");
    assert.strictEqual(winter.productCount, 12, "broad category rolls up: 2 direct + 4 kashmiri + 6 wool = 12");
    assert.strictEqual(winter.children?.length, 2, "broad category links to its children");
    // Children direct counts remain unchanged
    const kashmiri = tree.children.find((c) => c.slug === "kashmiri");
    assert.strictEqual(kashmiri?.productCount, 4, "child count is preserved");
    console.log("  ✅ PASS: 9. broad category product count rolls up child product counts without double counting");
  }

  // 10. Admin category actions parent validation (two levels maximum, self-parent, child cannot have parent).
  {
    const actionsSrc = readFileSync(
      path.join(process.cwd(), "src", "app", "actions", "admin", "catalogActions.ts"),
      "utf8",
    );
    assert.ok(
      /input\.parentId === id/.test(actionsSrc),
      "updateCategoryAction refuses self-parenting",
    );
    assert.ok(
      /childCount > 0/.test(actionsSrc),
      "updateCategoryAction refuses giving a parent to a category that has children",
    );
    assert.ok(
      /parent\.parentId !== null/.test(actionsSrc),
      "create and update category actions enforce maximum two levels",
    );
    console.log("  ✅ PASS: 10. admin actions enforce two levels maximum, self-parenting prevention, and childless parents");
  }
}
