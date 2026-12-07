import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/recovery-forms";
import { SetupBanner } from "@/components/layout/setup-banner";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Reset Password",
};

export default function ResetPasswordPage() {
  const configured = isSupabaseConfigured();

  return (
    <div className="space-y-4">
      {!configured && <SetupBanner />}
      <ResetPasswordForm disabled={!configured} />
    </div>
  );
}
