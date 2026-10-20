import assert from "node:assert";
import { toCartProduct } from "./operations";
import { resolveSelectedVariant, type VariantGroup } from "@/lib/productDetail";
import type { Product } from "@/lib/types";

/**
 * Regression tests for defect D3 (2026-10-20): the cart/checkout thumbnail was
 * always the product's first image, so a customer who chose the Navy variant saw
 * the Grey picture in the cart.
 */
const product = {
  id: "p1",
  slug: "demo",
  name: "Demo",
  brand: "Priyo Shop",
  price: 320,
  originalPrice: 320,
  images: ["/demo/shawl-grey.svg"],
  tone: "emerald",
  inStock: true,
} as unknown as Product;

export function runCartVariantImageTests() {
  console.log("=== CART VARIANT IMAGE REGRESSION TESTS ===");

  // 1. Variant image wins for the cart thumbnail
  {
    const cart = toCartProduct(product, { id: "v-nav", label: "Navy", image: "/demo/shawl-navy.svg" });
    assert.strictEqual(cart.image, "/demo/shawl-navy.svg", "cart thumbnail uses the variant image");
    assert.strictEqual(cart.variantId, "v-nav");
    console.log("  ✅ PASS: 1. cart thumbnail uses the selected variant's image");
  }

  // 2. No variant image (or no variant) keeps the product image
  {
    assert.strictEqual(toCartProduct(product, { id: "v", label: "x" }).image, "/demo/shawl-grey.svg");
    assert.strictEqual(toCartProduct(product, { id: "v", label: "x", image: "  " }).image, "/demo/shawl-grey.svg");
    assert.strictEqual(toCartProduct(product).image, "/demo/shawl-grey.svg");
    console.log("  ✅ PASS: 2. product image is the fallback");
  }

  // 3. resolveSelectedVariant passes the option image through
  {
    const groups: VariantGroup[] = [
      {
        id: "colour",
        label: "Colour",
        options: [
          { id: "grey", label: "Grey", variantId: "v-grey", imageUrl: "/demo/shawl-grey.svg" },
          { id: "navy", label: "Navy", variantId: "v-nav", imageUrl: "/demo/shawl-navy.svg" },
        ],
      },
    ] as unknown as VariantGroup[];
    const picked = resolveSelectedVariant(groups, { colour: "navy" });
    assert.strictEqual(picked?.id, "v-nav");
    assert.strictEqual(picked?.image, "/demo/shawl-navy.svg", "resolved selection carries the image");
    console.log("  ✅ PASS: 3. selected variant resolution carries the image");
  }

  console.log("=== CART VARIANT IMAGE TESTS PASSED ===");
}
