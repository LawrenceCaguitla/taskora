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
  searchParams: Promise<{ next?: string; deactivated?: string; error?: string }>;
}) {
  const { next, deactivated, error } = await searchParams;
  const configured = isSupabaseConfigured();

  const notice =
    deactivated === "1"
      ? "Your account has been deactivated. Your tasks and groups are safely preserved — sign in anytime to reactivate."
      : error === "link_expired"
        ? "That email link has expired or was already used. Request a fresh link or sign in below."
        : undefined;

  return (
    <div className="space-y-4">
      {!configured && <SetupBanner />}
      <AuthForm
        mode="login"
        nextPath={next}
        notice={notice}
        disabled={!configured}
      />
    </div>
  );
}
