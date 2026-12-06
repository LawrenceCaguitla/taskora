import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { SetupBanner } from "@/components/layout/setup-banner";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Register",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <div className="space-y-4">
      {!configured && <SetupBanner />}
      <AuthForm mode="register" nextPath={next} disabled={!configured} />
    </div>
  );
}
