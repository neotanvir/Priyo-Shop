import type { Metadata } from "next";
import GuestOnly from "@/components/auth/GuestOnly";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthCard from "@/components/auth/AuthCard";
import AuthHeader from "@/components/auth/AuthHeader";
import RegisterForm from "@/components/auth/RegisterForm";
import { extractRedirectParam } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Create Account | Priyo Shop",
  description: "Create your Priyo Shop account.",
};

interface RegisterPageProps {
  searchParams: Promise<{
    redirect?: string | string[];
    redirectTo?: string | string[];
    callbackUrl?: string | string[];
  }>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const redirectTo = extractRedirectParam(params);

  return (
    <GuestOnly redirectTo={redirectTo}>
      <AuthLayout>
        <AuthCard>
          <AuthHeader
            title="Create your account"
            subtitle="Join Priyo Shop and start shopping"
          />
          <RegisterForm redirectTo={redirectTo} requireEmail={false} />
        </AuthCard>
      </AuthLayout>
    </GuestOnly>
  );
}
