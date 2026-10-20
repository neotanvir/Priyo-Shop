import { COUPON_PER_USER_LIMIT_MESSAGE } from "./couponRules";

/** Customer-facing fallback shown when an order cannot be placed. */
export const ORDER_FAILED_MESSAGE = "অর্ডার সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।";

/** Shown when the database connection pool is saturated (Prisma P2024). */
export const SERVER_BUSY_MESSAGE =
  "সার্ভারে এখন চাপ বেশি। অনুগ্রহ করে কিছুক্ষণ পরে আবার অর্ডার করার চেষ্টা করুন।";

const STOCK_PATTERN = /^Insufficient stock available for (.+)\. Requested: (\d+)\.$/;

/**
 * Translates the known English domain messages thrown by the order pipeline
 * (stock, coupon limits) into Bengali for the customer. Messages without a
 * known translation are returned unchanged, so the sanitizer's pass-through
 * contract is preserved. The English text stays the internal contract — the
 * sanitizer still recognises safe messages by their English keywords.
 */
export function localizeCheckoutMessage(message: string): string {
  const stock = STOCK_PATTERN.exec(message);
  if (stock) {
    return `দুঃখিত, "${stock[1]}" পণ্যের পর্যাপ্ত স্টক নেই (আপনি চেয়েছেন: ${stock[2]}টি)।`;
  }
  switch (message) {
    case "This coupon is no longer active.":
      return "এই কুপনটি আর সক্রিয় নেই।";
    case "This coupon has reached its maximum usage limit.":
      return "এই কুপনের ব্যবহারের সর্বোচ্চ সীমা শেষ হয়েছে।";
    case COUPON_PER_USER_LIMIT_MESSAGE:
      return "আপনি এই কুপনটি সর্বোচ্চ সংখ্যক বার ব্যবহার করে ফেলেছেন।";
    default:
      return message;
  }
}
