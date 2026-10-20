import assert from "node:assert";
import { orderItemSkuLabel, toAdminOrderItem } from "./orderItemDisplay";

/**
 * Regression tests for defect D2 (2026-10-20): the admin order detail showed the
 * internal product id as "SKU" and omitted the variant, so two variants of one
 * product looked identical.
 */
export function runAdminOrderItemDisplayTests() {
  console.log("=== ADMIN ORDER ITEM DISPLAY REGRESSION TESTS ===");

  const record = {
    id: "oi1",
    productId: "prod-1",
    productName: "Demo Shawl",
    sku: "DEMO-WINTER-01-NAV",
    unitPrice: "320",
    quantity: 2,
    variant: { name: "Navy Blue" },
  };

  // 1. Stored line SKU and variant name are carried to the admin model
  {
    const item = toAdminOrderItem(record);
    assert.strictEqual(item.sku, "DEMO-WINTER-01-NAV", "line SKU is kept");
    assert.strictEqual(item.variantName, "Navy Blue", "variant name is kept");
    assert.strictEqual(item.price, 320, "unit price coerced to number");
    console.log("  ✅ PASS: 1. SKU and variant name reach the admin item");
  }

  // 2. A missing SKU is null, never the product id
  {
    const item = toAdminOrderItem({ ...record, sku: null, variant: null });
    assert.strictEqual(item.sku, null, "no SKU stays null (not the product id)");
    assert.strictEqual(item.variantName, null, "no variant → null");
    console.log("  ✅ PASS: 2. missing SKU is not replaced by the product id");
  }

  // 3. SKU label prefers the line SKU over the product SKU; never an id
  {
    assert.strictEqual(orderItemSkuLabel({ sku: "LINE-SKU" }, "PRODUCT-SKU"), "LINE-SKU");
    assert.strictEqual(orderItemSkuLabel({ sku: null }, "PRODUCT-SKU"), "PRODUCT-SKU");
    assert.strictEqual(orderItemSkuLabel({ sku: null }, null), "—");
    console.log("  ✅ PASS: 3. SKU label precedence");
  }

  console.log("=== ADMIN ORDER ITEM DISPLAY TESTS PASSED ===");
}
