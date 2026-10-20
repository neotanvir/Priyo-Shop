import {
  EMAIL_ALREADY_REGISTERED_MESSAGE,
  PHONE_ALREADY_REGISTERED_MESSAGE,
  SIGN_UP_FAILED_MESSAGE,
  localizeAuthError,
} from "./messages";
import type {
  ChangeEmailInput,
  ChangePasswordInput,
  FieldErrors,
  ForgotPasswordInput,
  LoginCredentials,
  RegisterInput,
  ResetPasswordInput,
} from "./types";

export const PASSWORD_MIN_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// --- Reusable field-level rules -------------------------------------------

export function emailError(value: string): string | undefined {
  if (!value.trim()) return "ইমেইল লিখুন।";
  if (!EMAIL_PATTERN.test(value.trim())) return "সঠিক ইমেইল ঠিকানা লিখুন।";
  return undefined;
}

/**
 * Email validation for the optional-email case (customer registration).
 * Empty is allowed; when present it must be well-formed.
 */
export function optionalEmailError(value: string): string | undefined {
  if (!value.trim()) return undefined;
  if (!EMAIL_PATTERN.test(value.trim())) return "সঠিক ইমেইল ঠিকানা লিখুন।";
  return undefined;
}

export function passwordError(value: string): string | undefined {
  if (!value) return "পাসওয়ার্ড লিখুন।";
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `পাসওয়ার্ড কমপক্ষে ${PASSWORD_MIN_LENGTH} অক্ষরের হতে হবে।`;
  }
  return undefined;
}

export function requiredError(value: string, label: string): string | undefined {
  return value.trim() ? undefined : `${label} লিখুন।`;
}

// Bangladeshi mobile numbers: optional +880/880/0 prefix, then 1[3-9] + 8 digits.
const PHONE_PATTERN = /^(?:\+?880|0)1[3-9]\d{8}$/;

/**
 * Canonical local form of a Bangladeshi mobile number: leading +880/880 stripped
 * to a single leading 0 (e.g. "+8801711..." -> "01711..."). Returns "" for empty
 * input. Used for DB uniqueness and to derive the email-less login sentinel.
 */
export function normalizePhone(value: string): string {
  const digits = value.replace(/[\s-]/g, "").trim();
  if (!digits) return "";
  if (PHONE_PATTERN.test(digits)) {
    // +8801... or 8801... -> 01...
    return digits.replace(/^\+?880/, "0");
  }
  return digits;
}

export function phoneError(value: string): string | undefined {
  const normalized = value.replace(/[\s-]/g, "").trim();
  if (!normalized) return "ফোন নম্বর লিখুন।";
  if (!PHONE_PATTERN.test(normalized)) return "সঠিক ফোন নম্বর লিখুন (যেমন: 01712345678)।";
  return undefined;
}

// --- Email-less (phone-only) customer support -----------------------------
//
// Better Auth's email/password flow needs an email-shaped, unique identifier.
// A customer who registers without an email is given a synthetic internal id of
// the form `{normalizedPhone}@phone.priyo-shop.xyz`. This sentinel is NEVER shown to
// the user and MUST be excluded from any real email sending / marketing / public
// display / exports. `PHONE_EMAIL_DOMAIN` is the single source of truth for that
// domain; use `isPhoneEmail` everywhere a real-email-vs-sentinel decision is made.

export const PHONE_EMAIL_DOMAIN = "@phone.priyo-shop.xyz";

/**
 * Build the internal sentinel identifier for a phone-only customer. `phone`
 * should already be normalized (see `normalizePhone`).
 */
export function createPhoneEmail(normalizedPhone: string): string {
  return `${normalizedPhone}${PHONE_EMAIL_DOMAIN}`;
}

/** True when an email is an internal phone-derived sentinel id. */
export function isPhoneEmail(email: string | null | undefined): boolean {
  return !!email && email.endsWith(PHONE_EMAIL_DOMAIN);
}

/**
 * Maps a raw Better Auth / network sign-up failure message onto the actionable
 * message shown to the user.
 *
 * Better Auth pre-checks duplicates by EMAIL only, so a duplicate PHONE reaches
 * Prisma and comes back as the generic "Failed to create user" — the historical
 * "Failed to create user when tried to create an account" bug. The pre-flight
 * conflict check catches most of these; this mapping covers the rest (check
 * failed open, or a race between check and sign-up). `hasEmail` decides which
 * identifier an ambiguous duplicate message should blame.
 */
export function mapSignUpErrorMessage(
  rawMessage: string | null | undefined,
  hasEmail: boolean,
  options: { passthroughRaw?: boolean } = {},
): string {
  const raw = (rawMessage || "").toLowerCase();

  if (raw.includes("user_phone_key") || raw.includes("phone")) {
    return PHONE_ALREADY_REGISTERED_MESSAGE;
  }
  if (raw.includes("user_email_key") || raw.includes("email")) {
    return EMAIL_ALREADY_REGISTERED_MESSAGE;
  }
  if (raw.includes("user already exists") || raw.includes("already registered")) {
    return hasEmail
      ? EMAIL_ALREADY_REGISTERED_MESSAGE
      : PHONE_ALREADY_REGISTERED_MESSAGE;
  }
  if (raw.includes("failed to create user")) {
    return hasEmail
      ? "আপনার অ্যাকাউন্ট তৈরি করা যায়নি — এই ইমেইল দিয়ে হয়তো আগেই অ্যাকাউন্ট খোলা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন অথবা লগ ইন করুন।"
      : "আপনার অ্যাকাউন্ট তৈরি করা যায়নি — এই ফোন নম্বর দিয়ে হয়তো আগেই অ্যাকাউন্ট খোলা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন অথবা লগ ইন করুন।";
  }

  // The res.error branch shows Better Auth's own message when nothing matches;
  // thrown exceptions (network layer) don't — they may leak internals.
  if (options.passthroughRaw && rawMessage) return localizeAuthError(rawMessage, SIGN_UP_FAILED_MESSAGE);
  return SIGN_UP_FAILED_MESSAGE;
}

export function matchError(value: string, other: string): string | undefined {
  if (!value) return "পাসওয়ার্ডটি আবার লিখুন।";
  return value === other ? undefined : "পাসওয়ার্ড দুটি মেলেনি।";
}

/** True when an error map has no entries. */
export function hasNoErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.keys(errors).length === 0;
}

/**
 * Login identifier validation: accepts either a valid Email address or a valid Bangladeshi Phone number.
 */
export function loginIdentifierError(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "ইমেইল বা ফোন নম্বর লিখুন।";

  if (trimmed.includes("@")) {
    if (!EMAIL_PATTERN.test(trimmed)) return "সঠিক ইমেইল ঠিকানা লিখুন।";
    return undefined;
  }

  const normalized = normalizePhone(trimmed);
  if (!PHONE_PATTERN.test(normalized)) {
    return "সঠিক ইমেইল ঠিকানা বা ফোন নম্বর লিখুন (যেমন: 01712345678)।";
  }
  return undefined;
}

export function validateLogin(values: LoginCredentials): FieldErrors<LoginCredentials> {
  const errors: FieldErrors<LoginCredentials> = {};
  const identifierError = loginIdentifierError(values.email);
  if (identifierError) errors.email = identifierError;
  // Login only requires a non-empty password (existing passwords may predate rules).
  if (!values.password) errors.password = "পাসওয়ার্ড লিখুন।";
  return errors;
}

export interface RegisterValidationOptions {
  /**
   * When true, email is mandatory.
   * When false (default), email is optional (customer registration).
   */
  requireEmail?: boolean;
}

export function validateRegister(
  values: RegisterInput,
  options: RegisterValidationOptions = {},
): FieldErrors<RegisterInput> {
  const errors: FieldErrors<RegisterInput> = {};
  const name = requiredError(values.name, "পূর্ণ নাম");
  if (name) errors.name = name;
  const email = options.requireEmail ? emailError(values.email) : optionalEmailError(values.email);
  if (email) errors.email = email;
  const phone = phoneError(values.phone);
  if (phone) errors.phone = phone;
  const password = passwordError(values.password);
  if (password) errors.password = password;
  const confirm = matchError(values.confirmPassword, values.password);
  if (confirm) errors.confirmPassword = confirm;
  if (!values.acceptTerms) errors.acceptTerms = "চালিয়ে যেতে অনুগ্রহ করে শর্তাবলিতে সম্মতি দিন।";
  return errors;
}

export function validateForgotPassword(
  values: ForgotPasswordInput,
): FieldErrors<ForgotPasswordInput> {
  const errors: FieldErrors<ForgotPasswordInput> = {};
  const email = emailError(values.email);
  if (email) errors.email = email;
  return errors;
}

export function validateResetPassword(
  values: ResetPasswordInput,
): FieldErrors<ResetPasswordInput> {
  const errors: FieldErrors<ResetPasswordInput> = {};
  const password = passwordError(values.password);
  if (password) errors.password = password;
  const confirm = matchError(values.confirmPassword, values.password);
  if (confirm) errors.confirmPassword = confirm;
  return errors;
}

export function validateChangePassword(
  values: ChangePasswordInput,
): FieldErrors<ChangePasswordInput> {
  const errors: FieldErrors<ChangePasswordInput> = {};
  if (!values.currentPassword) errors.currentPassword = "বর্তমান পাসওয়ার্ড লিখুন।";
  const newPassword = passwordError(values.newPassword);
  if (newPassword) errors.newPassword = newPassword;
  const confirm = matchError(values.confirmNewPassword, values.newPassword);
  if (confirm) errors.confirmNewPassword = confirm;
  if (values.currentPassword && values.newPassword && values.currentPassword === values.newPassword) {
    errors.newPassword = "নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ড থেকে আলাদা হতে হবে।";
  }
  return errors;
}

export interface ProfileInfoInput {
  name: string;
  phone: string;
}

export function validateProfileInfo(values: ProfileInfoInput): FieldErrors<ProfileInfoInput> {
  const errors: FieldErrors<ProfileInfoInput> = {};
  const name = requiredError(values.name, "নাম");
  if (name) errors.name = name;
  const phone = phoneError(values.phone);
  if (phone) errors.phone = phone;
  return errors;
}

export function validateChangeEmail(values: ChangeEmailInput): FieldErrors<ChangeEmailInput> {
  const errors: FieldErrors<ChangeEmailInput> = {};
  const newEmail = emailError(values.newEmail);
  if (newEmail) errors.newEmail = newEmail;
  return errors;
}
