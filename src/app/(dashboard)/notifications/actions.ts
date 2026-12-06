"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/supabase/auth";

export async function markNotificationReadAction(notificationId: string) {
  const auth = await getAuthContext();
  if (!auth) return;

  await auth.supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", auth.user.id);

  revalidatePath("/", "layout");
}

export async function markAllNotificationsReadAction() {
  const auth = await getAuthContext();
  if (!auth) return;

  await auth.supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", auth.user.id)
    .eq("is_read", false);

  revalidatePath("/", "layout");
}
