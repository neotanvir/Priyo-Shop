import assert from "node:assert";
import { buildListingOrderBy, buildListingWhere, SCOPE_NEW_ARRIVALS, SCOPE_UNDER_500, DEFAULT_LISTING_QUERY } from "./listing";
import { NEW_ARRIVAL_DAYS, UNDER_PRICE_LIMIT } from "./constants";

/** Pure tests for the storefront listing `where` / `orderBy` builders (no database). */
export function runListingWhereTests() {
  console.log("=== STOREFRONT LISTING QUERY BUILDER TESTS ===");
  const now = new Date("2026-12-01T00:00:00Z");

  // 1. Every listing is limited to live, active products
  {
    const where = buildListingWhere(DEFAULT_LISTING_QUERY, { kind: "all" }, now);
    assert.strictEqual(where.status, "ACTIVE");
    assert.strictEqual(where.deletedAt, null);
    console.log("  ✅ PASS: 1. only ACTIVE, non-deleted products are listed");
  }

  // 2. Under-500 collection is strictly below the limit
  {
    const where = buildListingWhere(DEFAULT_LISTING_QUERY, SCOPE_UNDER_500, now);
    assert.ok(JSON.stringify(where.AND).includes(`"lt":${UNDER_PRICE_LIMIT}`), "uses price < 500, not <=");
    assert.ok(!JSON.stringify(where.AND).includes('"lte"'), "never inclusive of the limit");
    console.log("  ✅ PASS: 2. Under BDT 500 uses a strict less-than on the real selling price");
  }

  // 3. New arrivals window is relative to `now`
  {
    const where = buildListingWhere(DEFAULT_LISTING_QUERY, SCOPE_NEW_ARRIVALS, now);
    const expected = new Date(now.getTime() - NEW_ARRIVAL_DAYS * 86_400_000).toISOString();
    assert.ok(JSON.stringify(where.AND).includes(expected), "createdAt >= now - 30 days");
    console.log("  ✅ PASS: 3. New Arrivals window is derived from createdAt");
  }

  // 4. Category scope + category filter do not double-apply
  {
    const scoped = buildListingWhere({ ...DEFAULT_LISTING_QUERY, category: "other" }, { kind: "category", slug: "kashmiri-shawls" }, now);
    const text = JSON.stringify(scoped.AND);
    assert.ok(text.includes("kashmiri-shawls"));
    assert.ok(!text.includes('"other"'), "fixed category scope wins over the category filter");
    console.log("  ✅ PASS: 4. fixed category scope overrides the category filter");
  }

  // 4b. Broad category scope includes products of its child categories
  {
    const broadScoped = buildListingWhere(
      DEFAULT_LISTING_QUERY,
      {
        kind: "category",
        slug: "winter-shawls",
        childSlugs: ["kashmirishawl", "wool-shawl"],
      },
      now,
    );
    const text = JSON.stringify(broadScoped.AND);
    assert.ok(text.includes('"winter-shawls"'), "includes parent slug");
    assert.ok(text.includes('"kashmirishawl"'), "includes first child slug");
    assert.ok(text.includes('"wool-shawl"'), "includes second child slug");
    assert.ok(text.includes('"in":'), "uses Prisma 'in' clause for single bounded query");
    console.log("  ✅ PASS: 4b. broad category scope includes parent and child categories in one bounded query");
  }

  // 5. Filters compose
  {
    const where = buildListingWhere(
      { ...DEFAULT_LISTING_QUERY, maxPrice: 400, colour: "Maroon", inStockOnly: true, q: "shawl" },
      { kind: "all" },
      now,
    );
    const text = JSON.stringify(where.AND);
    assert.ok(text.includes('"lt":400'), "price filter");
    assert.ok(text.includes("Maroon"), "colour filter");
    assert.ok(text.includes('"gt":0'), "in-stock filter");
    assert.ok(text.includes("shawl"), "search term");
    // colour is matched on a JSON path, never interpolated into SQL text
    assert.ok(text.includes("$.Colour") && text.includes("$.Color"), "colour matches both spellings via JSON path");
    console.log("  ✅ PASS: 5. price, colour, stock and search filters compose");
  }

  // 6. Sort orders are deterministic
  {
    assert.deepStrictEqual(buildListingOrderBy("price-asc")[0], { price: "asc" });
    assert.deepStrictEqual(buildListingOrderBy("price-desc")[0], { price: "desc" });
    assert.deepStrictEqual(buildListingOrderBy("newest")[0], { createdAt: "desc" });
    for (const sort of ["newest", "price-asc", "price-desc"] as const) {
      const order = buildListingOrderBy(sort);
      assert.ok(order.some((o) => "id" in o), `${sort} has an id tiebreaker for stable pagination`);
    }
    console.log("  ✅ PASS: 6. sort orders are stable (id tiebreaker)");
  }

  console.log("=== ALL LISTING QUERY BUILDER TESTS PASSED ===\n");
}

if (require.main === module) {
  runListingWhereTests();
}
