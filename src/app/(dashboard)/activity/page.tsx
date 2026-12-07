import type { Metadata } from "next";
import Link from "next/link";
import { CheckSquare, History, Users } from "lucide-react";
import {
  ActivityFeed,
  type EnrichedActivity,
} from "@/components/activity/activity-feed";
import { PageHeader } from "@/components/layout/page-header";
import { SetupBanner } from "@/components/layout/setup-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthContext, getInitials } from "@/lib/supabase/auth";
import type { ActivityLogItem, GroupRecord } from "@/lib/types";

export const metadata: Metadata = {
  title: "Activity Log",
};

interface ActorProfile {
  id: string;
  full_name: string;
  email: string;
}

export default async function ActivityLogPage() {
  const auth = await getAuthContext();

  if (!auth) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Activity Log"
          description="Track personal task history, collaborative group milestones, and account events in one place."
        />
        <SetupBanner />
      </div>
    );
  }

  const [{ data: rawLogs }, { data: groups }] = await Promise.all([
    auth.supabase
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<ActivityLogItem[]>(),
    auth.supabase
      .from("groups")
      .select("id, name")
      .returns<Pick<GroupRecord, "id" | "name">[]>(),
  ]);

  const logs = rawLogs ?? [];
  const actorIds = Array.from(new Set(logs.map((l) => l.user_id)));

  const { data: actorProfiles } = actorIds.length
    ? await auth.supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", actorIds)
        .returns<ActorProfile[]>()
    : { data: [] as ActorProfile[] };

  const actorMap = new Map((actorProfiles ?? []).map((p) => [p.id, p]));
  const groupMap = new Map((groups ?? []).map((g) => [g.id, g.name]));

  const entries: EnrichedActivity[] = logs.map((item) => {
    const profile = actorMap.get(item.user_id);
    const actorName =
      profile?.full_name || profile?.email || "Workspace Member";
    return {
      ...item,
      actorName,
      actorInitials: getInitials(profile?.full_name, profile?.email),
      groupName: item.group_id ? groupMap.get(item.group_id) ?? null : null,
    };
  });

  const taskEvents = entries.filter((e) => e.entity_type === "task").length;
  const groupEvents = entries.filter((e) => e.entity_type === "group").length;

  const summaryCards = [
    {
      label: "Total Events",
      value: entries.length,
      caption: "Recent workspace history",
      icon: History,
    },
    {
      label: "Task Updates",
      value: taskEvents,
      caption: "Created, completed, edited",
      icon: CheckSquare,
    },
    {
      label: "Group Activity",
      value: groupEvents,
      caption: "Joins, edits, role updates",
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Log"
        description="Track personal task history, collaborative group milestones, and account events in one place."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard">Back to Dashboard</Link>
          </Button>
        }
      />

      <section
        aria-label="Activity summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {summaryCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.label}
                </CardTitle>
                <Icon
                  className="h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tracking-tight text-foreground">
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.caption}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <ActivityFeed entries={entries} currentUserId={auth.user.id} />
    </div>
  );
}
