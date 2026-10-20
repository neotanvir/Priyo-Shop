import type { Metadata } from "next";
import GuestOnly from "@/components/auth/GuestOnly";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthCard from "@/components/auth/AuthCard";
import AuthHeader from "@/components/auth/AuthHeader";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "পাসওয়ার্ড রিসেট | প্রিয় শপ (Priyo Shop)",
  description: "আপনার প্রিয় শপ অ্যাকাউন্টের জন্য নতুন পাসওয়ার্ড দিন।",
};

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? (params.token[0] ?? "") : (params.token ?? "");

  return (
    <GuestOnly>
      <AuthLayout>
        <AuthCard>
          <AuthHeader title="নতুন পাসওয়ার্ড সেট করুন" subtitle="এমন একটি শক্তিশালী পাসওয়ার্ড দিন যা আপনার মনে থাকবে" />
          <ResetPasswordForm token={token} />
        </AuthCard>
      </AuthLayout>
    </GuestOnly>
  );
}
