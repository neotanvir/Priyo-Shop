import assert from "node:assert";
import { RESEND_MESSAGES, decideResendVerification } from "./resendVerification";
import { createPhoneEmail } from "./validation";

/**
 * Regression tests for defect D9: the "Resend verification email" button used to
 * claim success without sending anything. The decision is now explicit, and the
 * only outcome that may be reported as "sent" is a real send request.
 */
export function runResendVerificationTests() {
  console.log("=== RESEND VERIFICATION (D9) REGRESSION TESTS ===");

  const base = { signedIn: true, email: "buyer@example.com", emailVerified: false, smtpConfigured: true };

  // 1. The happy path is the only one that sends
  assert.strictEqual(decideResendVerification(base), "SEND");
  console.log("  ✅ PASS: 1. signed in + real unverified email + SMTP configured → send");

  // 2. Every blocker is reported honestly and never as a send
  assert.strictEqual(decideResendVerification({ ...base, signedIn: false }), "NOT_SIGNED_IN");
  assert.strictEqual(decideResendVerification({ ...base, email: null }), "NO_EMAIL");
  assert.strictEqual(decideResendVerification({ ...base, email: createPhoneEmail("01700000004") }), "NO_EMAIL");
  assert.strictEqual(decideResendVerification({ ...base, emailVerified: true }), "ALREADY_VERIFIED");
  assert.strictEqual(decideResendVerification({ ...base, smtpConfigured: false }), "EMAIL_NOT_CONFIGURED");
  console.log("  ✅ PASS: 2. not signed in / no email / already verified / SMTP missing are not sends");

  // 3. Precedence: a signed-out or email-less visitor is told that before SMTP status
  assert.strictEqual(decideResendVerification({ ...base, signedIn: false, smtpConfigured: false }), "NOT_SIGNED_IN");
  assert.strictEqual(decideResendVerification({ ...base, email: null, smtpConfigured: false }), "NO_EMAIL");
  console.log("  ✅ PASS: 3. blockers are reported in a stable order");

  // 4. Messages: Bengali, non-empty for every outcome except the internal SEND marker, and none claims delivery
  for (const [code, message] of Object.entries(RESEND_MESSAGES)) {
    if (code === "SEND") continue;
    assert.ok(/[ঀ-৿]/.test(message), `${code} message is Bengali`);
  }
  assert.ok(!RESEND_MESSAGES.EMAIL_NOT_CONFIGURED.includes("পাঠানো হয়েছে"), "the not-configured message must not claim a send");
  assert.ok(RESEND_MESSAGES.SENT.includes("অনুরোধ"), "the sent message says a request was made, not that mail arrived");
  console.log("  ✅ PASS: 4. messages are Bengali and never claim delivery without a send");

  console.log("=== RESEND VERIFICATION TESTS PASSED ===");
}
