"use client";

import { useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import AuthForm from "@/components/auth/AuthForm";
import TextField from "@/components/ui/TextField";
import {
  hasNoErrors,
  validateForgotPassword,
  type FieldErrors,
  type ForgotPasswordInput,
} from "@/lib/auth";
import { useLocale } from "@/components/i18n/LocaleProvider";

export default function ForgotPasswordForm() {
  const { tr } = useLocale();
  const { requestPasswordReset } = useAuth();

  const [values, setValues] = useState<ForgotPasswordInput>({ email: "" });
  const [errors, setErrors] = useState<FieldErrors<ForgotPasswordInput>>({});
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit() {
    const fieldErrors = validateForgotPassword(values);
    setErrors(fieldErrors);
    if (!hasNoErrors(fieldErrors)) return;

    setLoading(true);
    await requestPasswordReset(values);
    setLoading(false);
    setSent(true);
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-primary-50 text-primary-600">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <p className="text-sm text-ink-600">
          
          {tr("যদি")} <span className="font-semibold">{values.email}</span>  {tr("ইমেইলে কোনো অ্যাকাউন্ট থাকে, তাহলে আমরা পাসওয়ার্ড রিসেট করার একটি লিংক পাঠিয়েছি।")}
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
    <AuthForm
      onSubmit={handleSubmit}
      submitLabel={tr("রিসেট লিংক পাঠান")}
      loading={loading}
      footer={
        <p className="text-center text-sm text-ink-500">
           {tr("মনে পড়েছে?")}  <Link href="/login" className="font-semibold text-primary-600 hover:text-primary-700">
            
            {tr("লগ ইনে ফিরে যান")}
          </Link>
        </p>
      }
    >
      <TextField
        label={tr("ইমেইল")}
        type="email"
        inputMode="email"
        value={values.email}
        onChange={(email) => setValues({ email })}
        error={errors.email}
        autoComplete="email"
        required
      />
    </AuthForm>
  );
}
