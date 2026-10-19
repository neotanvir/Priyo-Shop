import type { AdminState, StoreSettings } from "./types";

/**
 * Initial client-side admin state. Priyo Shop ships with NO demo records here:
 * products, categories, orders and customers are managed through the
 * database-backed admin actions. Only the store settings have defaults.
 */
function seedSettings(): StoreSettings {
  return {
    storeName: "Priyo Shop",
    tagline: "শীতের সঙ্গী, সাশ্রয়ী শাল",
    supportEmail: "support@priyo-shop.xyz",
    supportPhone: "",
    address: "Bangladesh",
    currency: "BDT",
    currencySymbol: "৳",
    logoUrl: "",
    facebookUrl: "",
    instagramUrl: "",
    youtubeUrl: "",
    freeShippingThreshold: 0,
    codEnabled: true,
    onlinePaymentEnabled: false,
    guestCheckoutEnabled: true,
    maintenanceMode: false,
    delivery: {
      insideDhaka: { charge: 60, eta: "1–2 days" },
      dhakaPeripheral: { charge: 100, eta: "2–3 days" },
      outsideDhaka: { charge: 130, eta: "3–5 days" },
      sameDayAvailable: false,
      sameDayEta: "",
    },
  };
}

export function seedState(): AdminState {
  return {
    products: [],
    categories: [],
    brands: [],
    users: [],
    orders: [],
    coupons: [],
    media: [],
    homepage: { sections: [] },
    settings: seedSettings(),
  };
}
