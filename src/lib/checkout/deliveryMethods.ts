import type { DeliveryMethod, DeliveryMethodId } from "./types";

/**
 * Fallback delivery method used only for the client-side order snapshot shown
 * if the database lookup on the success page is unavailable. The real delivery
 * charge is always resolved server-side from the admin delivery settings, and
 * no delivery-time promise is made here.
 */
export const deliveryMethods: DeliveryMethod[] = [
  {
    id: "standard",
    label: "Standard Delivery",
    description: "ঠিকানায় ডেলিভারি",
    fee: 0,
    etaDays: "",
  },
];

export const DEFAULT_DELIVERY_METHOD_ID: DeliveryMethodId = "standard";

export function getDeliveryMethod(id: DeliveryMethodId): DeliveryMethod {
  return deliveryMethods.find((method) => method.id === id) ?? deliveryMethods[0];
}
