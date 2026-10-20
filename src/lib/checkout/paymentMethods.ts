import type { PaymentMethod, PaymentMethodId } from "./types";

/**
 * Payment gateways. Only Cash on Delivery is enabled today; SSLCommerz and
 * Stripe are declared but disabled so the selector and the rest of the flow
 * already account for them — each can be turned on by flipping `enabled` and
 * adding its integration behind the checkout submit, without reshaping the UI.
 */
export const paymentMethods: PaymentMethod[] = [
  {
    id: "cod",
    label: "ক্যাশ অন ডেলিভারি",
    description: "অর্ডার হাতে পাওয়ার সময় নগদ টাকা দিন",
    enabled: true,
  },
  {
    id: "sslcommerz",
    label: "বিকাশ / নগদ / কার্ড (SSLCommerz)",
    description: "অনলাইন পেমেন্ট — শীঘ্রই আসছে",
    enabled: false,
  },
  {
    id: "stripe",
    label: "আন্তর্জাতিক কার্ড (Stripe)",
    description: "আন্তর্জাতিক কার্ডে পেমেন্ট — শীঘ্রই আসছে",
    enabled: false,
  },
];

export const DEFAULT_PAYMENT_METHOD_ID: PaymentMethodId = "cod";

export function getPaymentMethod(id: PaymentMethodId): PaymentMethod {
  return paymentMethods.find((method) => method.id === id) ?? paymentMethods[0];
}
