import assert from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import { SMTP_TIMEOUTS, getSmtpTransport } from "./smtpClient";

/**
 * A misconfigured or unreachable mail server must fail in seconds and must not hold an
 * admin request open (production symptom: slow "create user" with SMTP unset).
 */
export function runSmtpTimeoutTests() {
  console.log("=== SMTP TIMEOUTS & NON-BLOCKING ADMIN EMAIL TESTS ===");

  // 1. Every transporter carries bounded timeouts (nodemailer defaults are minutes).
  {
    for (const sender of ["system", "support"] as const) {
      const options = (getSmtpTransport(sender) as unknown as { transporter: { options: Record<string, unknown> } }).transporter.options;
      assert.strictEqual(options.connectionTimeout, SMTP_TIMEOUTS.connectionMs);
      assert.strictEqual(options.greetingTimeout, SMTP_TIMEOUTS.greetingMs);
      assert.strictEqual(options.socketTimeout, SMTP_TIMEOUTS.socketMs);
    }
    assert.ok(SMTP_TIMEOUTS.connectionMs <= 15_000 && SMTP_TIMEOUTS.socketMs <= 30_000, "timeouts must stay short");
    console.log("  ✅ PASS: 1. SMTP transporters use bounded connection/greeting/socket timeouts");
  }

  // 2. createAdminUserAction sends the initial reset email after the response, never awaited inline.
  {
    const source = readFileSync(path.join(process.cwd(), "src", "app", "actions", "admin", "userActions.ts"), "utf8");
    const start = source.indexOf("export async function createAdminUserAction");
    const end = source.indexOf("export async function revokeUserSessionsAction");
    assert.ok(start >= 0 && end > start, "createAdminUserAction not found");
    const body = source.slice(start, end);
    assert.ok(/after\(\s*async\s*\(\)\s*=>/.test(body), "the reset email must be scheduled with after()");
    const outsideAfter = body.replace(/after\(\s*async\s*\(\)\s*=>\s*\{[\s\S]*?\n {6}\}\);/, "");
    assert.ok(!/await\s+auth\.api\.requestPasswordReset/.test(outsideAfter), "the reset email must not be awaited inline");
    console.log("  ✅ PASS: 2. admin user creation does not wait for the reset email");
  }
}
