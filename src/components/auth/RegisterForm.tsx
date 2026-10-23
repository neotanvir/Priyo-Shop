"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import AuthForm from "@/components/auth/AuthForm";
import PasswordField from "@/components/auth/PasswordField";
import TextField from "@/components/ui/TextField";
import {
  hasNoErrors,
  validateRegister,
  withRedirect,
  type FieldErrors,
  type RegisterInput,
} from "@/lib/auth";
import { useLocale } from "@/components/i18n/LocaleProvider";

interface RegisterFormProps {
  redirectTo: string;
  /**
   * When true, email is mandatory.
   * When false (default), email is optional (customer registration).
   */
  requireEmail?: boolean;
}

export default function RegisterForm({ redirectTo, requireEmail = false }: RegisterFormProps) {
  const { tr } = useLocale();
  const router = useRouter();
  const { register } = useAuth();
  const termsId = useId();

  const [values, setValues] = useState<RegisterInput>({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    acceptTerms: false,
  });
  const [errors, setErrors] = useState<FieldErrors<RegisterInput>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(patch: Partial<RegisterInput>) {
    setValues((prev) => ({ ...prev, ...patch }));
  }

  async function handleSubmit() {
    const fieldErrors = validateRegister(values, { requireEmail });
    setErrors(fieldErrors);
    if (!hasNoErrors(fieldErrors)) return;

    setLoading(true);
    setFormError(null);
    const result = await register(values);
    setLoading(false);

    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    router.replace(redirectTo);
  }

  return (
    <AuthForm
      onSubmit={handleSubmit}
      submitLabel={tr("অ্যাকাউন্ট তৈরি করুন")}
      loading={loading}
      error={formError}
      footer={
        <div className="flex flex-col gap-4">
          <p className="text-center text-sm text-ink-500">
             {tr("আগে থেকেই অ্যাকাউন্ট আছে?")}  <Link
              href={withRedirect("/login", redirectTo)}
              className="font-semibold text-primary-600 hover:text-primary-700"
            >
              
              {tr("লগ ইন")}
            </Link>
          </p>
        </div>
      }
    >
      <TextField
        label={tr("পূর্ণ নাম")}
        value={values.name}
        onChange={(name) => update({ name })}
        error={errors.name}
        autoComplete="name"
        required
      />
      <TextField
        label={requireEmail ? tr("ইমেইল") : tr("ইমেইল (ঐচ্ছিক)")}
        type="email"
        inputMode="email"
        value={values.email}
        onChange={(email) => update({ email })}
        error={errors.email}
        autoComplete="email"
        required={requireEmail}
      />
      <TextField
        label={tr("ফোন নম্বর")}
        type="tel"
        inputMode="tel"
        value={values.phone}
        onChange={(phone) => update({ phone })}
        error={errors.phone}
        autoComplete="tel"
        placeholder="01712345678"
        required
      />
      <PasswordField
        label={tr("পাসওয়ার্ড")}
        value={values.password}
        onChange={(password) => update({ password })}
        error={errors.password}
        autoComplete="new-password"
        required
      />
      <PasswordField
        label={tr("পাসওয়ার্ড নিশ্চিত করুন")}
        value={values.confirmPassword}
        onChange={(confirmPassword) => update({ confirmPassword })}
        error={errors.confirmPassword}
        autoComplete="new-password"
        required
      />

      <div className="flex flex-col gap-1">
        <label htmlFor={termsId} className="flex items-start gap-2 text-sm text-ink-600">
          <input
            id={termsId}
            type="checkbox"
            checked={values.acceptTerms}
            onChange={(event) => update({ acceptTerms: event.target.checked })}
            className="mt-0.5 size-4 rounded border-gray-300 text-primary-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          />
          <span>
             {tr("আমি")}  <Link href="/terms" className="font-semibold text-primary-600 hover:text-primary-700">
              
              {tr("শর্তাবলি")}
            </Link>  {tr("ও")}  <Link href="/privacy" className="font-semibold text-primary-600 hover:text-primary-700">
              
              {tr("গোপনীয়তা নীতি")}
            </Link>
              {tr("মেনে নিচ্ছি।")} </span>
        </label>
        {errors.acceptTerms && (
          <p className="text-xs font-medium text-accent-500">{tr(errors.acceptTerms)}</p>
        )}
      </div>
    </AuthForm>
  );
}
