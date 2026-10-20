/** Customer-facing auth messages (Bengali). Kept dependency-free so both the validators and the client can import it. */

export const TOO_MANY_ATTEMPTS_MESSAGE =
  "অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে এক মিনিট পরে আবার চেষ্টা করুন।";

export const LOGIN_FAILED_MESSAGE = "ইমেইল/ফোন নম্বর অথবা পাসওয়ার্ড সঠিক নয়।";

export const PHONE_ALREADY_REGISTERED_MESSAGE =
  "এই ফোন নম্বর দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে। অনুগ্রহ করে লগ ইন করুন অথবা অন্য নম্বর ব্যবহার করুন।";

export const EMAIL_ALREADY_REGISTERED_MESSAGE =
  "এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে। অনুগ্রহ করে লগ ইন করুন অথবা অন্য ইমেইল ব্যবহার করুন।";

export const SIGN_UP_FAILED_MESSAGE = "অ্যাকাউন্ট তৈরি করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।";

const LINK_INVALID_MESSAGE = "লিংকটি সঠিক নয় বা মেয়াদ শেষ হয়েছে।";

/**
 * Translates the English messages returned by the Better Auth server into
 * Bengali. Unknown messages (and raw network/internal errors) are replaced by
 * the caller's Bengali `fallback`, so technical text never reaches the customer.
 */
export function localizeAuthError(raw: string | null | undefined, fallback: string): string {
  const message = (raw ?? "").toLowerCase();
  if (!message) return fallback;

  if (message.includes("invalid email or password") || message.includes("invalid credentials")) {
    return LOGIN_FAILED_MESSAGE;
  }
  if (message.includes("invalid password")) return "পাসওয়ার্ড সঠিক নয়।";
  if (message.includes("email not verified")) {
    return "আপনার ইমেইল এখনো যাচাই করা হয়নি। অনুগ্রহ করে ইমেইল যাচাই করুন।";
  }
  if (message.includes("too many") || message.includes("rate limit")) return TOO_MANY_ATTEMPTS_MESSAGE;
  if (message.includes("invalid token") || message.includes("expired")) return LINK_INVALID_MESSAGE;
  if (message.includes("password too short") || (message.includes("password") && message.includes("at least"))) {
    return "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।";
  }
  if (message.includes("password too long")) return "পাসওয়ার্ডটি অনেক বড়। অনুগ্রহ করে ছোট পাসওয়ার্ড দিন।";
  return fallback;
}
