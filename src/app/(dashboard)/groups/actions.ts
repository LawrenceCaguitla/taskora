"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/supabase/auth";
import type { ActionState } from "@/lib/types";

function revalidateGroupViews(groupId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/groups");
  revalidatePath("/activity");
  if (groupId) {
    revalidatePath(`/groups/${groupId}`);
  }
}

export async function createGroupAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!name) {
    return { error: "Group name is required." };
  }
  if (name.length > 80) {
    return { error: "Group name must be 80 characters or fewer." };
  }

  const { data: groupId, error } = await auth.supabase.rpc(
    "create_group_with_owner",
    {
      p_name: name,
      p_description: description,
    }
  );

  if (error || !groupId) {
    return { error: error?.message ?? "Failed to create group." };
  }

  revalidateGroupViews(String(groupId));
  redirect(`/groups/${groupId}`);
}

export async function joinGroupAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const code = String(formData.get("inviteCode") ?? "").trim();
  if (!code) {
    return { error: "Please enter an invite code." };
  }

  const { data: groupId, error } = await auth.supabase.rpc(
    "join_group_by_code",
    {
      p_code: code,
    }
  );

  if (error || !groupId) {
    return {
      error: error?.message ?? "Could not find a group with that invite code.",
    };
  }

  revalidateGroupViews(String(groupId));
  redirect(`/groups/${groupId}`);
}

export async function updateGroupAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const groupId = String(formData.get("groupId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!groupId || !name) {
    return { error: "Group name is required." };
  }
  if (name.length > 80) {
    return { error: "Group name must be 80 characters or fewer." };
  }

  const { data, error } = await auth.supabase
    .from("groups")
    .update({ name, description: description.slice(0, 200) })
    .eq("id", groupId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { error: error.message };
  }
  if (!data) {
    return { error: "Only group owners or admins can update group details." };
  }

  await auth.supabase.from("activity_logs").insert({
    user_id: auth.user.id,
    group_id: groupId,
    entity_type: "group",
    action: "updated",
    summary: `Updated group details for "${name}"`,
  });

  revalidateGroupViews(groupId);
  return { success: "Group details saved." };
}

export async function updateMemberRoleAction(
  groupId: string,
  targetUserId: string,
  nextRole: "admin" | "member"
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  if (targetUserId === auth.user.id) {
    return { error: "You cannot change your own role." };
  }

  const { data, error } = await auth.supabase
    .from("group_members")
    .update({ role: nextRole })
    .eq("group_id", groupId)
    .eq("user_id", targetUserId)
    .select("user_id")
    .maybeSingle();

  if (error) {
    return { error: error.message };
  }
  if (!data) {
    return { error: "Only the group owner can change member roles." };
  }

  revalidateGroupViews(groupId);
  return { success: `Member role updated to ${nextRole}.` };
}

export async function removeMemberAction(
  groupId: string,
  targetUserId: string
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  if (targetUserId === auth.user.id) {
    return { error: "Use Leave Group to remove yourself." };
  }

  const { error } = await auth.supabase
    .from("group_members")
    .delete()
    .eq("group_id", groupId)
    .eq("user_id", targetUserId);

  if (error) {
    return { error: error.message };
  }

  revalidateGroupViews(groupId);
  return { success: "Member removed from group." };
}

export async function leaveGroupAction(groupId: string): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const { error } = await auth.supabase
    .from("group_members")
    .delete()
    .eq("group_id", groupId)
    .eq("user_id", auth.user.id);

  if (error) {
    return { error: error.message };
  }

  revalidateGroupViews(groupId);
  redirect("/groups");
}

export async function deleteGroupAction(groupId: string): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const { error } = await auth.supabase
    .from("groups")
    .delete()
    .eq("id", groupId);

  if (error) {
    return { error: error.message };
  }

  revalidateGroupViews(groupId);
  redirect("/groups");
}
