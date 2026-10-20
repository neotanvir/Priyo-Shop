"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth/betterAuth";
import { tryGetAuthenticatedUser } from "@/lib/auth/serverAuth";
import { decideResendVerification, RESEND_MESSAGES, type ResendOutcome } from "@/lib/auth/resendVerification";
import { isSmtpConfigured } from "@/lib/email/smtpClient";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rateLimit";

const RESEND_RULE = { window: 60, max: 3 } as const;

export interface ResendVerificationResult {
  ok: boolean;
  code: ResendOutcome;
  message: string;
}

function result(code: ResendOutcome): ResendVerificationResult {
  return { ok: code === "SENT", code, message: RESEND_MESSAGES[code] };
}

/**
 * Asks Better Auth to send a fresh verification email to the signed-in user's
 * real email address. It reports the truth: it only says "sent" when SMTP is
 * configured and Better Auth accepted the request, and it explains clearly when
 * nothing can be sent (not signed in, no email, already verified, no SMTP).
 */
export async function resendVerificationEmailAction(): Promise<ResendVerificationResult> {
  const user = await tryGetAuthenticatedUser();

  const record = user
    ? await prisma.user.findUnique({ where: { id: user.id }, select: { emailVerified: true } })
    : null;

  const decision = decideResendVerification({
    signedIn: Boolean(user),
    email: user?.email,
    emailVerified: Boolean(record?.emailVerified),
    smtpConfigured: isSmtpConfigured(),
  });

  if (decision !== "SEND" || !user?.email) return result(decision);

  if (!checkRateLimit(`action:resend-verification:${user.id}`, RESEND_RULE).allowed) {
    return result("THROTTLED");
  }

  try {
    await auth.api.sendVerificationEmail({
      body: { email: user.email, callbackURL: "/verify-email" },
      headers: await headers(),
    });
    return result("SENT");
  } catch (error) {
    console.error("[auth] resendVerificationEmailAction failed:", error instanceof Error ? error.message : error);
    return result("FAILED");
  }
}
