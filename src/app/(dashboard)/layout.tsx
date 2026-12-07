import { DeactivatedScreen } from "@/components/auth/deactivated-screen";
import { AppShell, type ShellUser } from "@/components/layout/app-shell";
import { getAuthContext, getInitials } from "@/lib/supabase/auth";
import type { NotificationItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getAuthContext();

  if (auth && auth.profile.account_status === "deactivated") {
    return (
      <DeactivatedScreen
        email={auth.profile.email || auth.user.email || ""}
        deactivatedAt={auth.profile.deactivated_at}
      />
    );
  }

  let notifications: NotificationItem[] = [];
  if (auth) {
    const { data } = await auth.supabase
      .from("notifications")
      .select("*")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(15)
      .returns<NotificationItem[]>();
    notifications = data ?? [];
  }

  const shellUser: ShellUser = auth
    ? {
        id: auth.user.id,
        name: auth.profile.full_name || auth.user.email || "Taskora User",
        email: auth.profile.email || auth.user.email || "",
        initials: getInitials(auth.profile.full_name, auth.user.email),
        signedIn: true,
      }
    : {
        name: "Setup Mode",
        email: "Connect Supabase in .env.local",
        initials: "TK",
        signedIn: false,
      };

  return (
    <AppShell user={shellUser} notifications={notifications}>
      {children}
    </AppShell>
  );
}
