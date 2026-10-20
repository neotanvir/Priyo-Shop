import assert from "node:assert";
import {
  LOGIN_FAILED_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
  localizeAuthError,
} from "./messages";
import { loginIdentifierError, passwordError, validateLogin, validateRegister } from "./validation";

/**
 * Regression tests for the Bengali auth messages (Stage 3). Better Auth returns
 * English messages; the client must show Bengali and never leak raw technical text.
 */
export function runAuthMessageTests() {
  console.log("=== AUTH MESSAGE LOCALIZATION REGRESSION TESTS ===");

  // 1. Known Better Auth messages map to Bengali
  {
    assert.strictEqual(localizeAuthError("Invalid email or password", "x"), LOGIN_FAILED_MESSAGE);
    assert.strictEqual(localizeAuthError("INVALID_CREDENTIALS", "x"), "x", "unknown code style falls back");
    assert.strictEqual(localizeAuthError("Invalid credentials.", "x"), LOGIN_FAILED_MESSAGE);
    assert.strictEqual(localizeAuthError("Email not verified", "x"), "আপনার ইমেইল এখনো যাচাই করা হয়নি। অনুগ্রহ করে ইমেইল যাচাই করুন।");
    assert.strictEqual(localizeAuthError("Too many requests", "x"), TOO_MANY_ATTEMPTS_MESSAGE);
    assert.strictEqual(localizeAuthError("Invalid token", "x"), "লিংকটি সঠিক নয় বা মেয়াদ শেষ হয়েছে।");
    assert.strictEqual(localizeAuthError("Password too short", "x"), "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
    console.log("  ✅ PASS: 1. known server messages are localized");
  }

  // 2. Unknown / empty / technical text is replaced by the Bengali fallback
  {
    assert.strictEqual(localizeAuthError("TypeError: Failed to fetch", "ফলব্যাক"), "ফলব্যাক");
    assert.strictEqual(localizeAuthError(undefined, "ফলব্যাক"), "ফলব্যাক");
    assert.strictEqual(localizeAuthError("", "ফলব্যাক"), "ফলব্যাক");
    console.log("  ✅ PASS: 2. raw technical text never reaches the customer");
  }

  // 3. Field validators produce Bengali
  {
    const login = validateLogin({ email: "", password: "", rememberMe: false });
    assert.strictEqual(login.email, "ইমেইল বা ফোন নম্বর লিখুন।");
    assert.strictEqual(login.password, "পাসওয়ার্ড লিখুন।");
    assert.strictEqual(loginIdentifierError("abc"), "সঠিক ইমেইল ঠিকানা বা ফোন নম্বর লিখুন (যেমন: 01712345678)।");
    assert.strictEqual(passwordError("abc"), "পাসওয়ার্ড কমপক্ষে 8 অক্ষরের হতে হবে।");
    const reg = validateRegister({
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    });
    assert.strictEqual(reg.name, "পূর্ণ নাম লিখুন।");
    assert.strictEqual(reg.phone, "ফোন নম্বর লিখুন।");
    assert.strictEqual(reg.acceptTerms, "চালিয়ে যেতে অনুগ্রহ করে শর্তাবলিতে সম্মতি দিন।");
    console.log("  ✅ PASS: 3. field validators return Bengali messages");
  }

  console.log("=== AUTH MESSAGE LOCALIZATION TESTS PASSED ===");
}
