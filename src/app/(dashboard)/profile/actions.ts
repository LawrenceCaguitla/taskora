"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/supabase/auth";
import type { ActionState } from "@/lib/types";

export async function updateProfileAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const workspaceTitle = String(formData.get("workspaceTitle") ?? "").trim();

  if (!fullName) {
    return { error: "Display name is required." };
  }
  if (fullName.length > 80) {
    return { error: "Display name must be 80 characters or fewer." };
  }

  const { error } = await auth.supabase
    .from("profiles")
    .update({
      full_name: fullName,
      workspace_title: workspaceTitle.slice(0, 100),
    })
    .eq("id", auth.user.id);

  if (error) {
    return { error: error.message };
  }

  await auth.supabase.from("activity_logs").insert({
    user_id: auth.user.id,
    group_id: null,
    entity_type: "account",
    action: "profile_updated",
    summary: `Updated profile details (${fullName})`,
  });

  revalidatePath("/", "layout");
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath("/activity");
  return { success: "Profile updated." };
}
