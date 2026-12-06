"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/supabase/auth";
import type { ActionState } from "@/lib/types";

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

  revalidatePath("/dashboard");
  revalidatePath("/groups");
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

  revalidatePath("/dashboard");
  revalidatePath("/groups");
  redirect(`/groups/${groupId}`);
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

  revalidatePath("/dashboard");
  revalidatePath("/groups");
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

  revalidatePath("/dashboard");
  revalidatePath("/groups");
  redirect("/groups");
}
