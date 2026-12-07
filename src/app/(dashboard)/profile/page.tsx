import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { SetupBanner } from "@/components/layout/setup-banner";
import { ProfileForm } from "@/components/profile/profile-form";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthContext, getInitials } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  const auth = await getAuthContext();

  if (!auth) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Profile"
          description="Manage your personal identity and workspace profile information."
        />
        <SetupBanner />
      </div>
    );
  }

  const [{ count: totalTasks }, { count: completedTasks }, { count: groupCount }] =
    await Promise.all([
      auth.supabase
        .from("tasks")
        .select("*", { count: "exact", head: true })
        .eq("user_id", auth.user.id),
      auth.supabase
        .from("tasks")
        .select("*", { count: "exact", head: true })
        .eq("user_id", auth.user.id)
        .eq("status", "done"),
      auth.supabase
        .from("group_members")
        .select("*", { count: "exact", head: true })
        .eq("user_id", auth.user.id),
    ]);

  const initials = getInitials(auth.profile.full_name, auth.profile.email);
  const memberSince = new Date(auth.profile.created_at).toLocaleDateString(
    "en-US",
    { month: "short", day: "numeric", year: "numeric" }
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Manage your personal identity and workspace profile information."
      />

      <Card>
        <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="text-lg">{initials}</AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-foreground">
                  {auth.profile.full_name || "Taskora User"}
                </h2>
                {auth.profile.workspace_title && (
                  <Badge variant="secondary">
                    {auth.profile.workspace_title}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {auth.profile.email}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              {auth.profile.account_status === "deactivated"
                ? "Deactivated"
                : "Active"}
            </Badge>
            <Badge variant="outline">
              {auth.user.email_confirmed_at ? "Email Verified" : "Unverified"}
            </Badge>
            <Badge variant="outline">Member since {memberSince}</Badge>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ProfileForm profile={auth.profile} />

        <Card>
          <CardHeader>
            <CardTitle>Account Summary</CardTitle>
            <CardDescription>Your live workspace totals.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3.5 py-2.5">
              <span className="text-muted-foreground">Tasks Created</span>
              <span className="font-semibold text-foreground">
                {totalTasks ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3.5 py-2.5">
              <span className="text-muted-foreground">Tasks Completed</span>
              <span className="font-semibold text-foreground">
                {completedTasks ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3.5 py-2.5">
              <span className="text-muted-foreground">Groups Joined</span>
              <span className="font-semibold text-foreground">
                {groupCount ?? 0}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
