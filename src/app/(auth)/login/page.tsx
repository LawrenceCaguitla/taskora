import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { SetupBanner } from "@/components/layout/setup-banner";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Log In",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <div className="space-y-4">
      {!configured && <SetupBanner />}
      <AuthForm mode="login" nextPath={next} disabled={!configured} />
    </div>
  );
}
