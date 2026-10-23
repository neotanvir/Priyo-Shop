import type { Metadata } from "next";
import GuestOnly from "@/components/auth/GuestOnly";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthCard from "@/components/auth/AuthCard";
import AuthHeader from "@/components/auth/AuthHeader";
import LoginForm from "@/components/auth/LoginForm";
import { extractRedirectParam } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "লগ ইন | প্রিয় শপ (Priyo Shop)",
  description: "আপনার প্রিয় শপ অ্যাকাউন্টে লগ ইন করুন।",
};

interface LoginPageProps {
  searchParams: Promise<{
    redirect?: string | string[];
    redirectTo?: string | string[];
    callbackUrl?: string | string[];
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { tr } = await getI18n();
  const params = await searchParams;
  const redirectTo = extractRedirectParam(params);

  return (
    <GuestOnly redirectTo={redirectTo}>
      <AuthLayout>
        <AuthCard>
          <AuthHeader title={tr("আবার স্বাগতম")} subtitle={tr("আপনার প্রিয় শপ অ্যাকাউন্টে লগ ইন করুন")} />
          <LoginForm redirectTo={redirectTo} />
        </AuthCard>
      </AuthLayout>
    </GuestOnly>
  );
}
