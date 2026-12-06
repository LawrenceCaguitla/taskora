"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/supabase/auth";
import type { ActionState, DefaultView } from "@/lib/types";

const VALID_VIEWS = new Set<DefaultView>(["/dashboard", "/tasks", "/groups"]);

export async function updatePreferencesAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const view = String(formData.get("defaultView") ?? "/dashboard") as DefaultView;
  if (!VALID_VIEWS.has(view)) {
    return { error: "Invalid default landing view." };
  }

  const { error } = await auth.supabase
    .from("profiles")
    .update({ default_view: view })
    .eq("id", auth.user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/settings");
  return { success: "Workspace preferences saved." };
}

export async function updatePasswordAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password.length < 6) {
    return { error: "New password must be at least 6 characters." };
  }
  if (password !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  const { error } = await auth.supabase.auth.updateUser({ password });

  if (error) {
    return { error: error.message };
  }

  return { success: "Password updated successfully." };
}
