import type { Metadata } from "next";
import GuestOnly from "@/components/auth/GuestOnly";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthCard from "@/components/auth/AuthCard";
import AuthHeader from "@/components/auth/AuthHeader";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "পাসওয়ার্ড ভুলে গেছেন? | প্রিয় শপ (Priyo Shop)",
  description: "আপনার প্রিয় শপ অ্যাকাউন্টের পাসওয়ার্ড রিসেট করুন।",
};

export default async function ForgotPasswordPage() {
  const { tr } = await getI18n();
  return (
    <GuestOnly>
      <AuthLayout>
        <AuthCard>
          <AuthHeader
            title={tr("পাসওয়ার্ড ভুলে গেছেন?")}
            subtitle={tr("আপনার ইমেইল দিন, আমরা পাসওয়ার্ড রিসেটের লিংক পাঠিয়ে দেব")}
          />
          <ForgotPasswordForm />
        </AuthCard>
      </AuthLayout>
    </GuestOnly>
  );
}
