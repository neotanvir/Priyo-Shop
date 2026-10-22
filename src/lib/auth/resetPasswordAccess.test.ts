import assert from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * A password-reset link must work in a browser that already has a session. Wrapping the page
 * in <GuestOnly> redirected signed-in users (e.g. an admin) to their dashboard, so the reset
 * form never appeared and the password was never changed.
 */
export function runResetPasswordAccessTests() {
  console.log("=== PASSWORD RESET PAGE ACCESS (SIGNED-IN BROWSER) TESTS ===");

  const pagePath = path.join(process.cwd(), "src", "app", "(auth)", "reset-password", "page.tsx");
  const source = readFileSync(pagePath, "utf8");

  // 1. The reset page is not guest-only.
  {
    const code = source.replace(/\/\/.*$/gm, "");
    assert.ok(!/GuestOnly/.test(code), "reset-password page must not use GuestOnly");
    assert.ok(/ResetPasswordForm/.test(code), "reset-password page must render the reset form");
    console.log("  ✅ PASS: 1. reset-password page renders the form for signed-in users too");
  }

  // 2. The login and register pages stay guest-only (unchanged behaviour).
  {
    for (const name of ["login", "register"]) {
      const text = readFileSync(path.join(process.cwd(), "src", "app", "(auth)", name, "page.tsx"), "utf8");
      assert.ok(/<GuestOnly/.test(text), `${name} page must stay guest-only`);
    }
    console.log("  ✅ PASS: 2. login and register stay guest-only");
  }
}
