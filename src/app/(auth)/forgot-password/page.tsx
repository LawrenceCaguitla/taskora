import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/recovery-forms";
import { SetupBanner } from "@/components/layout/setup-banner";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Forgot Password",
};

export default function ForgotPasswordPage() {
  const configured = isSupabaseConfigured();

  return (
    <div className="space-y-4">
      {!configured && <SetupBanner />}
      <ForgotPasswordForm disabled={!configured} />
    </div>
  );
}
