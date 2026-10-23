import type { Metadata } from "next";
import GuestOnly from "@/components/auth/GuestOnly";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthCard from "@/components/auth/AuthCard";
import AuthHeader from "@/components/auth/AuthHeader";
import RegisterForm from "@/components/auth/RegisterForm";
import { extractRedirectParam } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "অ্যাকাউন্ট তৈরি করুন | প্রিয় শপ (Priyo Shop)",
  description: "আপনার প্রিয় শপ অ্যাকাউন্ট তৈরি করুন।",
};

interface RegisterPageProps {
  searchParams: Promise<{
    redirect?: string | string[];
    redirectTo?: string | string[];
    callbackUrl?: string | string[];
  }>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const { tr } = await getI18n();
  const params = await searchParams;
  const redirectTo = extractRedirectParam(params);

  return (
    <GuestOnly redirectTo={redirectTo}>
      <AuthLayout>
        <AuthCard>
          <AuthHeader
            title={tr("আপনার অ্যাকাউন্ট তৈরি করুন")}
            subtitle={tr("প্রিয় শপে যোগ দিন এবং কেনাকাটা শুরু করুন")}
          />
          <RegisterForm redirectTo={redirectTo} requireEmail={false} />
        </AuthCard>
      </AuthLayout>
    </GuestOnly>
  );
}
