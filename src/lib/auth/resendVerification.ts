import { isPhoneEmail } from "./validation";

/**
 * Decision logic for "resend verification email" (D9).
 *
 * The button used to show "Verification email sent." without calling anything.
 * The action now reports what really happened, so the decision is a pure
 * function: the caller supplies the facts, it returns what to do.
 */

export type ResendDecision =
  | "SEND"
  | "NOT_SIGNED_IN"
  | "NO_EMAIL"
  | "ALREADY_VERIFIED"
  | "EMAIL_NOT_CONFIGURED";

export interface ResendFacts {
  signedIn: boolean;
  /** The account's stored email (a phone-derived sentinel counts as "no email"). */
  email: string | null | undefined;
  emailVerified: boolean;
  /** True when SMTP credentials are present in the server environment. */
  smtpConfigured: boolean;
}

export function decideResendVerification(facts: ResendFacts): ResendDecision {
  if (!facts.signedIn) return "NOT_SIGNED_IN";
  if (!facts.email || isPhoneEmail(facts.email)) return "NO_EMAIL";
  if (facts.emailVerified) return "ALREADY_VERIFIED";
  if (!facts.smtpConfigured) return "EMAIL_NOT_CONFIGURED";
  return "SEND";
}

export type ResendOutcome = ResendDecision | "SENT" | "FAILED" | "THROTTLED";

/** Customer-facing text per outcome. "SENT" says a request was made — delivery itself cannot be confirmed. */
export const RESEND_MESSAGES: Record<ResendOutcome, string> = {
  SEND: "",
  SENT: "যাচাইকরণ ইমেইল পাঠানোর অনুরোধ করা হয়েছে। কয়েক মিনিটের মধ্যে ইনবক্স দেখুন, স্প্যাম ফোল্ডারও দেখে নিন।",
  NOT_SIGNED_IN: "ইমেইল আবার পাঠাতে হলে আগে লগ ইন করুন।",
  NO_EMAIL: "আপনার অ্যাকাউন্টে কোনো ইমেইল ঠিকানা নেই, তাই যাচাইকরণ ইমেইল পাঠানো যাবে না।",
  ALREADY_VERIFIED: "আপনার ইমেইল ইতিমধ্যে যাচাই করা হয়েছে।",
  EMAIL_NOT_CONFIGURED:
    "এই মুহূর্তে ইমেইল পাঠানো যাচ্ছে না। অনুগ্রহ করে পরে আবার চেষ্টা করুন অথবা আমাদের সাথে যোগাযোগ করুন।",
  FAILED: "যাচাইকরণ ইমেইল পাঠানো যায়নি। অনুগ্রহ করে কিছুক্ষণ পরে আবার চেষ্টা করুন।",
  THROTTLED: "অনেকবার চেষ্টা করা হয়েছে। অনুগ্রহ করে এক মিনিট পরে আবার চেষ্টা করুন।",
};
