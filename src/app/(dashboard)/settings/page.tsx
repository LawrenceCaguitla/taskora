import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { SetupBanner } from "@/components/layout/setup-banner";
import { SettingsForms } from "@/components/settings/settings-forms";
import { getAuthContext } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const auth = await getAuthContext();

  if (!auth) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Settings"
          description="Configure your workspace preferences, appearance, and account security."
        />
        <SetupBanner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Configure your workspace preferences, appearance, and account security."
      />
      <SettingsForms
        defaultView={auth.profile.default_view}
        email={auth.profile.email || auth.user.email || ""}
        emailVerified={Boolean(auth.user.email_confirmed_at)}
      />
    </div>
  );
}
