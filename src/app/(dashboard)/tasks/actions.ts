"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/supabase/auth";
import type { ActionState, TaskPriority, TaskStatus } from "@/lib/types";

const VALID_PRIORITIES = new Set<TaskPriority>(["low", "medium", "high"]);
const VALID_STATUSES = new Set<TaskStatus>(["todo", "in_progress", "done"]);

function revalidateTaskViews(groupId?: string | null) {
  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  revalidatePath("/groups");
  if (groupId) {
    revalidatePath(`/groups/${groupId}`);
  }
}

export async function createTaskAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const rawPriority = String(formData.get("priority") ?? "medium") as TaskPriority;
  const dueDate = String(formData.get("dueDate") ?? "").trim() || null;
  const groupId = String(formData.get("groupId") ?? "").trim() || null;
  const assignedTo = String(formData.get("assignedTo") ?? "").trim() || null;

  if (!title) {
    return { error: "Task title is required." };
  }
  if (title.length > 200) {
    return { error: "Task title must be 200 characters or fewer." };
  }

  const priority: TaskPriority = VALID_PRIORITIES.has(rawPriority)
    ? rawPriority
    : "medium";

  try {
    const { error } = await auth.supabase.from("tasks").insert({
      user_id: auth.user.id,
      group_id: groupId,
      title,
      description,
      priority,
      due_date: dueDate,
      assigned_to: groupId ? assignedTo : null,
    });

    if (error) {
      return { error: error.message };
    }

    revalidateTaskViews(groupId);
    return { success: "Task added." };
  } catch {
    return { error: "Could not add task right now. Please try again." };
  }
}

export async function toggleTaskStatusAction(
  taskId: string,
  nextStatus: TaskStatus,
  groupId?: string | null
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  if (!taskId || !VALID_STATUSES.has(nextStatus)) {
    return { error: "Invalid task status." };
  }

  try {
    const { data, error } = await auth.supabase
      .from("tasks")
      .update({ status: nextStatus })
      .eq("id", taskId)
      .select("id")
      .maybeSingle();

    if (error) {
      return { error: error.message };
    }

    if (!data) {
      return {
        error: "This task could not be updated. It may have been deleted or access changed.",
      };
    }

    revalidateTaskViews(groupId);
    return { success: "Status updated." };
  } catch {
    return {
      error: "Unable to save task status. Check your connection and try again.",
    };
  }
}

export async function updateTaskAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const taskId = String(formData.get("taskId") ?? "").trim();
  const groupId = String(formData.get("groupId") ?? "").trim() || null;
  const title = String(formData.get("title") ?? "").trim();
  const rawPriority = String(formData.get("priority") ?? "medium") as TaskPriority;
  const rawStatus = String(formData.get("status") ?? "todo") as TaskStatus;
  const dueDate = String(formData.get("dueDate") ?? "").trim() || null;
  const assignedTo = String(formData.get("assignedTo") ?? "").trim() || null;

  if (!taskId || !title) {
    return { error: "Task title is required." };
  }

  try {
    const { data, error } = await auth.supabase
      .from("tasks")
      .update({
        title,
        priority: VALID_PRIORITIES.has(rawPriority) ? rawPriority : "medium",
        status: VALID_STATUSES.has(rawStatus) ? rawStatus : "todo",
        due_date: dueDate,
        assigned_to: groupId ? assignedTo : null,
      })
      .eq("id", taskId)
      .select("id")
      .maybeSingle();

    if (error) {
      return { error: error.message };
    }
    if (!data) {
      return { error: "Task not found or you no longer have permission to edit it." };
    }

    revalidateTaskViews(groupId);
    return { success: "Task updated." };
  } catch {
    return { error: "Could not save changes. Please try again." };
  }
}

export async function deleteTaskAction(
  taskId: string,
  groupId?: string | null
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  try {
    const { error } = await auth.supabase.from("tasks").delete().eq("id", taskId);

    if (error) {
      return { error: error.message };
    }

    revalidateTaskViews(groupId);
    return { success: "Task deleted." };
  } catch {
    return { error: "Could not delete task. Please try again." };
  }
}
