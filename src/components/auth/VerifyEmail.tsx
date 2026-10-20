"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MailCheck, XCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import { useAuth } from "@/components/auth/AuthProvider";

interface VerifyEmailProps {
  token?: string;
}

type VerifyStatus = "pending" | "verifying" | "success" | "error";

export default function VerifyEmail({ token }: VerifyEmailProps) {
  const { verifyEmail } = useAuth();
  const [status, setStatus] = useState<VerifyStatus>(token ? "verifying" : "pending");
  const [resent, setResent] = useState(false);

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
        <p className="text-sm text-ink-600">আপনার ইমেইল যাচাই করা হচ্ছে…</p>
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
          আপনার ইমেইল যাচাই হয়েছে। অ্যাকাউন্ট নিশ্চিত করার জন্য ধন্যবাদ!
        </p>
        <Button href="/">প্রিয় শপে যান</Button>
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
          এই লিংকটি যাচাই করা যায়নি। এর মেয়াদ শেষ হয়ে থাকতে পারে।
        </p>
        <Link
          href="/login"
          className="text-sm font-semibold text-primary-600 hover:text-primary-700"
        >
          লগ ইনে ফিরে যান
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
        আমরা আপনার ইমেইলে একটি যাচাইকরণ লিংক পাঠিয়েছি। অ্যাকাউন্ট নিশ্চিত করতে লিংকটি খুলুন।
      </p>
      {resent ? (
        <p className="text-sm font-medium text-success-600">যাচাইকরণ ইমেইল পাঠানো হয়েছে।</p>
      ) : (
        <Button type="button" variant="outline" onClick={() => setResent(true)}>
          যাচাইকরণ ইমেইল আবার পাঠান
        </Button>
      )}
      <Link href="/" className="text-sm font-semibold text-ink-500 hover:text-primary-600">
        হোমে ফিরে যান
      </Link>
    </div>
  );
}
