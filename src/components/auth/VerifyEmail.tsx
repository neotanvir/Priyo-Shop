"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MailCheck, XCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import { useAuth } from "@/components/auth/AuthProvider";
import { resendVerificationEmailAction } from "@/app/actions/auth/verificationActions";
import { RESEND_MESSAGES } from "@/lib/auth/resendVerification";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface VerifyEmailProps {
  token?: string;
}

type VerifyStatus = "pending" | "verifying" | "success" | "error";

export default function VerifyEmail({ token }: VerifyEmailProps) {
  const { tr } = useLocale();
  const { verifyEmail } = useAuth();
  const [status, setStatus] = useState<VerifyStatus>(token ? "verifying" : "pending");
  const [resend, setResend] = useState<{ state: "idle" | "sending" | "sent" | "error"; message: string }>({
    state: "idle",
    message: "",
  });

  async function handleResend() {
    if (resend.state === "sending") return;
    setResend({ state: "sending", message: "" });
    try {
      const result = await resendVerificationEmailAction();
      setResend({ state: result.ok ? "sent" : "error", message: result.message });
    } catch {
      setResend({ state: "error", message: RESEND_MESSAGES.FAILED });
    }
  }

  useEffect(() => {
    if (!token) return;
    let active = true;
    verifyEmail(token).then((result) => {
      if (active) setStatus(result.ok ? "success" : "error");
    });
    return () => {
      active = false;
    };
  }, [token, verifyEmail]);

  if (status === "verifying") {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <Loader2 className="size-8 animate-spin text-primary-600" aria-hidden="true" />
        <p className="text-sm text-ink-600">{tr("আপনার ইমেইল যাচাই করা হচ্ছে…")}</p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-success-500/10 text-success-600">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <p className="text-sm text-ink-600">
          
          {tr("আপনার ইমেইল যাচাই হয়েছে। অ্যাকাউন্ট নিশ্চিত করার জন্য ধন্যবাদ!")}
        </p>
        <Button href="/">{tr("প্রিয় শপে যান")}</Button>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-accent-500/10 text-accent-500">
          <XCircle className="size-6" aria-hidden="true" />
        </span>
        <p className="text-sm text-ink-600">
          
          {tr("এই লিংকটি যাচাই করা যায়নি। এর মেয়াদ শেষ হয়ে থাকতে পারে।")}
        </p>
        <Link
          href="/login"
          className="text-sm font-semibold text-primary-600 hover:text-primary-700"
        >
          
          {tr("লগ ইনে ফিরে যান")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-primary-50 text-primary-600">
        <MailCheck className="size-6" aria-hidden="true" />
      </span>
      <p className="text-sm text-ink-600">
        
        {tr("আপনার ইমেইল যাচাই করতে ইমেইলে পাঠানো লিংকটি খুলুন। ইমেইল না পেলে নিচের বোতামে আবার পাঠানোর অনুরোধ করুন।")}
      </p>
      {resend.state === "sent" && (
        <p role="status" className="text-sm font-medium text-success-600">
          {tr(resend.message)}
        </p>
      )}
      {resend.state === "error" && (
        <p role="alert" className="text-sm font-medium text-accent-500">
          {tr(resend.message)}
        </p>
      )}
      {resend.state !== "sent" && (
        <Button type="button" variant="outline" onClick={handleResend} disabled={resend.state === "sending"}>
          {resend.state === "sending" ? tr("পাঠানো হচ্ছে…") : tr("যাচাইকরণ ইমেইল আবার পাঠান")}
        </Button>
      )}
      <Link href="/" className="text-sm font-semibold text-ink-500 hover:text-primary-600">
        
        {tr("হোমে ফিরে যান")}
      </Link>
    </div>
  );
}
