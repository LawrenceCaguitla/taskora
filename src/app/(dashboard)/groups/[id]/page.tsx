import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupDangerButton } from "@/components/groups/group-danger-button";
import { GroupEditForm } from "@/components/groups/group-edit-form";
import { GroupMembersCard } from "@/components/groups/group-members-card";
import { GroupRealtimeSync } from "@/components/groups/group-realtime-sync";
import { InviteLinkCard } from "@/components/groups/invite-link-card";
import { PageHeader } from "@/components/layout/page-header";
import { SetupBanner } from "@/components/layout/setup-banner";
import { LoadErrorState } from "@/components/loading/load-error-state";
import { TaskWorkspace } from "@/components/tasks/task-workspace";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthContext } from "@/lib/supabase/auth";
import type {
  GroupMemberWithProfile,
  GroupRecord,
  GroupRole,
  TaskCategory,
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
  role: GroupRole;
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
    { data: categories },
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
    auth.supabase
      .from("task_categories")
      .select("*")
      .eq("group_id", id)
      .order("created_at", { ascending: true })
      .returns<TaskCategory[]>(),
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
  const currentRole: GroupRole = currentMember?.role ?? "member";
  const isOwner = currentRole === "owner";
  const canEditGroup = currentRole === "owner" || currentRole === "admin";

  return (
    <div className="space-y-6">
      <GroupRealtimeSync groupId={group.id} />

      <PageHeader
        title={group.name}
        badge={
          currentRole === "owner"
            ? "Owner"
            : currentRole === "admin"
              ? "Admin"
              : "Member"
        }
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
            categories={categories ?? []}
            groupId={group.id}
            currentUserId={auth.user.id}
            members={members}
            heading="Shared Tasks"
          />
        </div>

        <div className="space-y-6">
          <InviteLinkCard inviteCode={group.invite_code} />

          <GroupMembersCard
            groupId={group.id}
            members={members}
            currentUserId={auth.user.id}
            currentRole={currentRole}
          />

          {canEditGroup && (
            <GroupEditForm
              groupId={group.id}
              initialName={group.name}
              initialDescription={group.description}
            />
          )}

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
