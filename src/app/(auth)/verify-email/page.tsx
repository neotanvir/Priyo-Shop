import type { Metadata } from "next";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthCard from "@/components/auth/AuthCard";
import AuthHeader from "@/components/auth/AuthHeader";
import VerifyEmail from "@/components/auth/VerifyEmail";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "ইমেইল যাচাই | প্রিয় শপ (Priyo Shop)",
  description: "আপনার প্রিয় শপ ইমেইল ঠিকানা নিশ্চিত করুন।",
};

interface VerifyEmailPageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const { tr } = await getI18n();
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;

  return (
    <AuthLayout>
      <AuthCard>
        <AuthHeader title={tr("আপনার ইমেইল যাচাই করুন")} subtitle={tr("অ্যাকাউন্ট সুরক্ষিত রাখতে আপনার ঠিকানা নিশ্চিত করুন")} />
        <VerifyEmail token={token} />
      </AuthCard>
    </AuthLayout>
  );
}
