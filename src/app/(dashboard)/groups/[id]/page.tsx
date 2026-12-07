import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupDangerButton } from "@/components/groups/group-danger-button";
import { GroupRealtimeSync } from "@/components/groups/group-realtime-sync";
import { InviteLinkCard } from "@/components/groups/invite-link-card";
import { PageHeader } from "@/components/layout/page-header";
import { SetupBanner } from "@/components/layout/setup-banner";
import { LoadErrorState } from "@/components/loading/load-error-state";
import { TaskWorkspace } from "@/components/tasks/task-workspace";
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
import type {
  GroupMemberWithProfile,
  GroupRecord,
  TaskItem,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "Group Details",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RawMember {
  group_id: string;
  user_id: string;
  role: "owner" | "member";
  joined_at: string;
}

interface ProfileLookup {
  id: string;
  full_name: string;
  email: string;
}

export default async function GroupDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const auth = await getAuthContext();

  if (!auth) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Group Details"
          backHref="/groups"
          backLabel="Back to Groups"
          description="Shared workspace for collaborative tasks and group members."
        />
        <SetupBanner />
      </div>
    );
  }

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const [
    { data: group, error: groupError },
    { data: rawMembers, error: membersError },
    { data: tasks, error: tasksError },
  ] = await Promise.all([
    auth.supabase
      .from("groups")
      .select("*")
      .eq("id", id)
      .maybeSingle<GroupRecord>(),
    auth.supabase
      .from("group_members")
      .select("group_id, user_id, role, joined_at")
      .eq("group_id", id)
      .order("joined_at", { ascending: true })
      .returns<RawMember[]>(),
    auth.supabase
      .from("tasks")
      .select("*")
      .eq("group_id", id)
      .order("created_at", { ascending: false })
      .returns<TaskItem[]>(),
  ]);

  if (groupError || membersError || tasksError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Group Details"
          backHref="/groups"
          backLabel="Back to Groups"
          description="Shared workspace for collaborative tasks and group members."
        />
        <LoadErrorState
          title="Could not load group details"
          description={
            groupError?.message ||
            membersError?.message ||
            tasksError?.message ||
            "Please try again."
          }
        />
      </div>
    );
  }

  if (!group) {
    notFound();
  }

  const memberIds = (rawMembers ?? []).map((m) => m.user_id);
  const { data: memberProfiles } = memberIds.length
    ? await auth.supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", memberIds)
        .returns<ProfileLookup[]>()
    : { data: [] as ProfileLookup[] };

  const profileMap = new Map(
    (memberProfiles ?? []).map((p) => [p.id, p])
  );

  const members: GroupMemberWithProfile[] = (rawMembers ?? []).map((m) => ({
    ...m,
    profile: profileMap.get(m.user_id) ?? null,
  }));

  const currentMember = members.find((m) => m.user_id === auth.user.id);
  const isOwner = currentMember?.role === "owner";

  return (
    <div className="space-y-6">
      <GroupRealtimeSync groupId={group.id} />

      <PageHeader
        title={group.name}
        badge={isOwner ? "Owner" : "Member"}
        backHref="/groups"
        backLabel="Back to Groups"
        description={
          group.description ||
          "Collaborate on shared tasks with everyone in this group."
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TaskWorkspace
            tasks={tasks ?? []}
            groupId={group.id}
            currentUserId={auth.user.id}
            members={members}
            heading="Shared Tasks"
          />
        </div>

        <div className="space-y-6">
          <InviteLinkCard inviteCode={group.invite_code} />

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Members</CardTitle>
                <Badge variant="secondary">{members.length}</Badge>
              </div>
              <CardDescription>
                Everyone with access to this group&apos;s tasks.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {members.map((member) => {
                  const name =
                    member.profile?.full_name ||
                    member.profile?.email ||
                    "Member";
                  const email = member.profile?.email || "";
                  return (
                    <li
                      key={member.user_id}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback>
                            {getInitials(name, email)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {name}
                            {member.user_id === auth.user.id && (
                              <span className="ml-1 text-xs text-muted-foreground">
                                (You)
                              </span>
                            )}
                          </p>
                          {email && (
                            <p className="truncate text-xs text-muted-foreground">
                              {email}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge
                        variant={
                          member.role === "owner" ? "default" : "outline"
                        }
                        className="shrink-0 capitalize"
                      >
                        {member.role}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Group Controls</CardTitle>
              <CardDescription>
                {isOwner
                  ? "Deleting removes the group and all of its shared tasks."
                  : "Leave this workspace if you no longer need access."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GroupDangerButton
                groupId={group.id}
                mode={isOwner ? "delete" : "leave"}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
