import assert from "node:assert";
import { createOrder } from "./order";
import type { CartItem } from "@/lib/cart";
import type { CheckoutFormState, DeliveryMethod } from "./types";
import { deliveryMethods } from "./deliveryMethods";
import { paymentMethods } from "./paymentMethods";

/**
 * Regression tests for the order-confirmation snapshot built at checkout.
 * Defect D1 (2026-10-20): the snapshot used the static fallback delivery method
 * (fee 0), so the confirmation page showed Delivery ৳0 / Total ৳640 although
 * the order was stored and charged ৳70 / ৳710.
 */

const cartItem = {
  product: { id: "p1", slug: "demo", name: "Demo", brand: "Priyo Shop", price: 320, originalPrice: 320, image: "", inStock: true },
  quantity: 2,
} as unknown as CartItem;

function formState(): CheckoutFormState {
  return {
    contact: { fullName: "Test", phone: "01700000001", email: "" },
    address: { line1: "x", line2: "", city: "Dhaka City (North)", district: "Dhaka", postcode: "" },
    deliveryMethodId: deliveryMethods[0].id,
    paymentMethodId: paymentMethods[0].id,
    coupon: null,
  } as unknown as CheckoutFormState;
}

export function runCheckoutOrderSnapshotTests() {
  console.log("=== CHECKOUT ORDER SNAPSHOT REGRESSION TESTS ===");

  // 1. The charged delivery method is used for fee, label and total (D1)
  {
    const charged: DeliveryMethod = {
      id: "standard",
      label: "Inside Dhaka City",
      description: "",
      fee: 70,
      etaDays: "",
    };
    const order = createOrder({ form: formState(), items: [cartItem], subtotal: 640, deliveryMethod: charged });
    assert.strictEqual(order.totals.deliveryFee, 70, "snapshot delivery fee must be the charged fee");
    assert.strictEqual(order.totals.total, 710, "snapshot total must include the charged delivery fee");
    assert.strictEqual(order.deliveryMethod.label, "Inside Dhaka City", "snapshot keeps the charged delivery label");
    console.log("  ✅ PASS: 1. snapshot uses the delivery fee the customer was charged");
  }

  // 2. Without an explicit method the static fallback is still used
  {
    const order = createOrder({ form: formState(), items: [cartItem], subtotal: 640 });
    assert.strictEqual(order.totals.deliveryFee, deliveryMethods[0].fee, "fallback fee unchanged");
    console.log("  ✅ PASS: 2. fallback behaviour is unchanged when no method is passed");
  }

  console.log("=== CHECKOUT ORDER SNAPSHOT TESTS PASSED ===");
}
