import type { Metadata } from "next";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthCard from "@/components/auth/AuthCard";
import AuthHeader from "@/components/auth/AuthHeader";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "পাসওয়ার্ড রিসেট | প্রিয় শপ (Priyo Shop)",
  description: "আপনার প্রিয় শপ অ্যাকাউন্টের জন্য নতুন পাসওয়ার্ড দিন।",
};

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { tr } = await getI18n();
  const params = await searchParams;
  const token = Array.isArray(params.token) ? (params.token[0] ?? "") : (params.token ?? "");

  // Deliberately not wrapped in <GuestOnly>: a valid reset link must work even when the
  // browser already holds a session (e.g. an admin resetting a password), otherwise the
  // link just redirects to the dashboard and the password is never changed.
  return (
    <AuthLayout>
      <AuthCard>
        <AuthHeader title={tr("নতুন পাসওয়ার্ড সেট করুন")} subtitle={tr("এমন একটি শক্তিশালী পাসওয়ার্ড দিন যা আপনার মনে থাকবে")} />
        <ResetPasswordForm token={token} />
      </AuthCard>
    </AuthLayout>
  );
}
