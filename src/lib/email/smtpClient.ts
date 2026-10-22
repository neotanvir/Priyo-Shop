import "server-only";
import nodemailer from "nodemailer";

/**
 * The host provides two separate mailboxes, each with its own SMTP
 * credentials: `noreply@priyo-shop.xyz` for system/transactional mail and
 * `info@priyo-shop.xyz` for anything a recipient might reasonably reply to.
 * Credentials are read from environment variables only — never hardcoded —
 * and the address itself falls back to the documented mailbox name if unset
 * (that's a routing default, not a secret, so a fallback is safe).
 */
export type EmailSender = "system" | "support";

interface SenderConfig {
  address: string;
  user: string;
  pass: string;
}

function senderConfig(sender: EmailSender): SenderConfig {
  if (sender === "support") {
    return {
      address: process.env.SMTP_SUPPORT_USER || "info@priyo-shop.xyz",
      user: process.env.SMTP_SUPPORT_USER || "",
      pass: process.env.SMTP_SUPPORT_PASS || "",
    };
  }

  return {
    address: process.env.SMTP_SYSTEM_USER || "noreply@priyo-shop.xyz",
    user: process.env.SMTP_SYSTEM_USER || "",
    pass: process.env.SMTP_SYSTEM_PASS || "",
  };
}

/** The address mail from this sender identity should appear to come from. */
export function senderAddress(sender: EmailSender): string {
  return senderConfig(sender).address;
}

// One transporter per sender identity, created lazily and reused — avoids
// reconnecting on every send while still keeping the two mailboxes' auth
// fully independent.
const transporters = new Map<EmailSender, nodemailer.Transporter>();

export const SMTP_TIMEOUTS = { connectionMs: 10_000, greetingMs: 10_000, socketMs: 20_000 } as const;

export function getSmtpTransport(sender: EmailSender): nodemailer.Transporter {
  const cached = transporters.get(sender);
  if (cached) return cached;

  const { user, pass } = senderConfig(sender);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: (process.env.SMTP_SECURE ?? "true") === "true",
    auth: { user, pass },
    // Bounded waits: an unreachable or misconfigured mail server must fail in
    // seconds, never hold a request open (nodemailer's defaults are minutes).
    connectionTimeout: SMTP_TIMEOUTS.connectionMs,
    greetingTimeout: SMTP_TIMEOUTS.greetingMs,
    socketTimeout: SMTP_TIMEOUTS.socketMs,
  });

  transporters.set(sender, transport);
  return transport;
}

/**
 * True when the server environment has the SMTP settings needed to send system
 * email. Checks presence only — it never connects and never exposes a value.
 */
export function isSmtpConfigured(sender: EmailSender = "system"): boolean {
  const user = sender === "support" ? process.env.SMTP_SUPPORT_USER : process.env.SMTP_SYSTEM_USER;
  const pass = sender === "support" ? process.env.SMTP_SUPPORT_PASS : process.env.SMTP_SYSTEM_PASS;
  return Boolean(process.env.SMTP_HOST && user && pass);
}
