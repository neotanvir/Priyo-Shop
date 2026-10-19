import assert from "node:assert";
import { listingHref, parseListingQuery, totalPagesFor } from "./listingParams";

/**
 * Storefront listing query-string parsing. The URL is untrusted input, so
 * these tests focus on sanitisation and on stable round-tripping.
 */
export function runListingParamsTests() {
  console.log("=== STOREFRONT LISTING PARAMS TESTS ===");

  // 1. Defaults for an empty query string
  {
    const q = parseListingQuery({});
    assert.deepStrictEqual(q, {
      q: "",
      category: "",
      maxPrice: null,
      colour: "",
      inStockOnly: false,
      sort: "newest",
      page: 1,
    });
    console.log("  ✅ PASS: 1. empty query yields defaults");
  }

  // 2. Valid values are accepted
  {
    const q = parseListingQuery({
      q: "  warm   shawl ",
      category: "kashmiri-shawls",
      price: "500",
      colour: "Maroon",
      stock: "in",
      sort: "price-asc",
      page: "3",
    });
    assert.strictEqual(q.q, "warm shawl", "whitespace collapsed");
    assert.strictEqual(q.category, "kashmiri-shawls");
    assert.strictEqual(q.maxPrice, 500);
    assert.strictEqual(q.colour, "Maroon");
    assert.strictEqual(q.inStockOnly, true);
    assert.strictEqual(q.sort, "price-asc");
    assert.strictEqual(q.page, 3);
    console.log("  ✅ PASS: 2. valid values parsed and normalised");
  }

  // 3. Hostile / malformed values fall back safely
  {
    const q = parseListingQuery({
      category: "Kashmiri Shawls; DROP TABLE",
      price: "-5",
      sort: "price; DROP",
      page: "-2",
      stock: "yes",
    });
    assert.strictEqual(q.category, "", "non-slug category rejected");
    assert.strictEqual(q.maxPrice, null, "negative price rejected");
    assert.strictEqual(q.sort, "newest", "unknown sort falls back to newest");
    assert.strictEqual(q.page, 1, "negative page falls back to 1");
    assert.strictEqual(q.inStockOnly, false, "only stock=in enables the filter");
    assert.strictEqual(parseListingQuery({ price: "abc" }).maxPrice, null, "non-numeric price rejected");
    assert.strictEqual(parseListingQuery({ page: "99999999" }).page, 500, "page is capped");
    console.log("  ✅ PASS: 3. malformed values fall back to safe defaults");
  }

  // 4. Overlong text is truncated; control characters stripped
  {
    const q = parseListingQuery({ q: "a".repeat(500) + "\u0000\u0007" });
    assert.strictEqual(q.q.length, 60, "text bounded to 60 chars");
    assert.ok(!/[\u0000-\u001f]/.test(q.q), "control characters removed");
    console.log("  ✅ PASS: 4. text input bounded and sanitised");
  }

  // 5. Array-valued params use the first value
  {
    const q = parseListingQuery({ sort: ["price-desc", "price-asc"], page: ["2", "9"] });
    assert.strictEqual(q.sort, "price-desc");
    assert.strictEqual(q.page, 2);
    console.log("  ✅ PASS: 5. repeated params use the first value");
  }

  // 6. href building omits defaults and round-trips
  {
    assert.strictEqual(listingHref("/products", parseListingQuery({})), "/products");
    const href = listingHref("/products", parseListingQuery({ price: "400", sort: "price-desc", page: "2" }));
    assert.strictEqual(href, "/products?price=400&sort=price-desc&page=2");
    const back = parseListingQuery(Object.fromEntries(new URL(href, "https://x.test").searchParams));
    assert.strictEqual(back.maxPrice, 400);
    assert.strictEqual(back.sort, "price-desc");
    assert.strictEqual(back.page, 2);
    console.log("  ✅ PASS: 6. listingHref omits defaults and round-trips");
  }

  // 7. Page count maths
  {
    assert.strictEqual(totalPagesFor(0, 12), 1);
    assert.strictEqual(totalPagesFor(12, 12), 1);
    assert.strictEqual(totalPagesFor(13, 12), 2);
    console.log("  ✅ PASS: 7. totalPagesFor");
  }

  console.log("=== ALL LISTING PARAMS TESTS PASSED ===\n");
}

if (require.main === module) {
  runListingParamsTests();
}
