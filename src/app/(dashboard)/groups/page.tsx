import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FolderKanban, Users } from "lucide-react";
import { GroupActionsPanel } from "@/components/groups/group-actions-panel";
import { PageHeader } from "@/components/layout/page-header";
import { SetupBanner } from "@/components/layout/setup-banner";
import { LoadErrorState } from "@/components/loading/load-error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthContext } from "@/lib/supabase/auth";
import type { GroupRecord, GroupRole } from "@/lib/types";

export const metadata: Metadata = {
  title: "Groups",
};

interface MembershipRow {
  group_id: string;
  user_id: string;
  role: GroupRole;
}

interface TaskCountRow {
  group_id: string | null;
  status: string;
}

export default async function GroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ join?: string }>;
}) {
  const { join } = await searchParams;
  const auth = await getAuthContext();

  if (!auth) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Groups"
          description="Collaborate with teammates, friends, or study partners in shared task workspaces."
        />
        <SetupBanner />
      </div>
    );
  }

  const [
    { data: groupsData, error: groupsError },
    { data: memberRows, error: membersError },
    { data: taskRows, error: tasksError },
  ] = await Promise.all([
    auth.supabase
      .from("groups")
      .select("*")
      .order("created_at", { ascending: false })
      .returns<GroupRecord[]>(),
    auth.supabase
      .from("group_members")
      .select("group_id, user_id, role")
      .returns<MembershipRow[]>(),
    auth.supabase
      .from("tasks")
      .select("group_id, status")
      .not("group_id", "is", null)
      .returns<TaskCountRow[]>(),
  ]);

  if (groupsError || membersError || tasksError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Groups"
          description="Collaborate with teammates, friends, or study partners in shared task workspaces."
        />
        <LoadErrorState
          title="Could not load your groups"
          description={
            groupsError?.message ||
            membersError?.message ||
            tasksError?.message ||
            "Please try again."
          }
        />
      </div>
    );
  }

  const groups = groupsData ?? [];
  const memberships = memberRows ?? [];
  const groupTasks = taskRows ?? [];

  const memberCountByGroup = new Map<string, number>();
  const myRoleByGroup = new Map<string, GroupRole>();
  for (const row of memberships) {
    memberCountByGroup.set(
      row.group_id,
      (memberCountByGroup.get(row.group_id) ?? 0) + 1
    );
    if (row.user_id === auth.user.id) {
      myRoleByGroup.set(row.group_id, row.role);
    }
  }

  const openTaskCountByGroup = new Map<string, number>();
  for (const row of groupTasks) {
    if (row.group_id && row.status !== "done") {
      openTaskCountByGroup.set(
        row.group_id,
        (openTaskCountByGroup.get(row.group_id) ?? 0) + 1
      );
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Groups"
        description="Collaborate with teammates, friends, or study partners in shared task workspaces."
      />

      <GroupActionsPanel initialInviteCode={join ?? ""} />

      <section aria-label="Your groups" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Your Workspaces ({groups.length})
          </h2>
        </div>

        {groups.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div
                className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground"
                aria-hidden="true"
              >
                <Users className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-foreground">
                You haven&apos;t joined any groups yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Create a new group above or paste an invite code shared by a
                teammate.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => {
              const myRole =
                myRoleByGroup.get(group.id) ??
                (group.created_by === auth.user.id ? "owner" : "member");
              const memberCount = memberCountByGroup.get(group.id) ?? 1;
              const openCount = openTaskCountByGroup.get(group.id) ?? 0;

              return (
                <Card key={group.id} className="flex flex-col">
                  <CardHeader className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"
                        aria-hidden="true"
                      >
                        <FolderKanban className="h-4 w-4" />
                      </div>
                      <Badge
                        variant={myRole === "owner" ? "default" : "secondary"}
                        className="capitalize"
                      >
                        {myRole}
                      </Badge>
                    </div>
                    <CardTitle>{group.name}</CardTitle>
                    <CardDescription className="line-clamp-2 leading-relaxed">
                      {group.description || "Shared collaborative task space."}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                      <span>
                        {memberCount} {memberCount === 1 ? "member" : "members"}
                      </span>
                      <span>
                        {openCount} open {openCount === 1 ? "task" : "tasks"}
                      </span>
                    </div>
                  </CardContent>
                  <CardFooter className="border-t border-border pt-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-between"
                      asChild
                    >
                      <Link href={`/groups/${group.id}`}>
                        <span>Open Group</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
