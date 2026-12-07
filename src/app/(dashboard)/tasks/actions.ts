"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/supabase/auth";
import type { ActionState, TaskPriority, TaskStatus } from "@/lib/types";

const VALID_PRIORITIES = new Set<TaskPriority>(["low", "medium", "high"]);
const VALID_STATUSES = new Set<TaskStatus>(["todo", "in_progress", "done"]);
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function sanitizeColor(raw: FormDataEntryValue | null): string | null {
  const value = String(raw ?? "").trim();
  return HEX_COLOR_RE.test(value) ? value.toUpperCase() : null;
}

function revalidateTaskViews(groupId?: string | null) {
  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  revalidatePath("/groups");
  revalidatePath("/activity");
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
  const categoryId = String(formData.get("categoryId") ?? "").trim() || null;
  const color = sanitizeColor(formData.get("color"));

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
    const payload: Record<string, unknown> = {
      user_id: auth.user.id,
      group_id: groupId,
      title,
      description,
      priority,
      due_date: dueDate,
      assigned_to: groupId ? assignedTo : null,
    };
    if (categoryId) payload.category_id = categoryId;
    if (color) payload.color = color;

    const { error } = await auth.supabase.from("tasks").insert(payload);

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
        error:
          "This task could not be updated. It may have been deleted or access changed.",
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
  const categoryId = String(formData.get("categoryId") ?? "").trim() || null;
  const color = sanitizeColor(formData.get("color"));

  if (!taskId || !title) {
    return { error: "Task title is required." };
  }

  try {
    const updatePayload: Record<string, unknown> = {
      title,
      priority: VALID_PRIORITIES.has(rawPriority) ? rawPriority : "medium",
      status: VALID_STATUSES.has(rawStatus) ? rawStatus : "todo",
      due_date: dueDate,
      assigned_to: groupId ? assignedTo : null,
      category_id: categoryId,
      color,
    };

    const { data, error } = await auth.supabase
      .from("tasks")
      .update(updatePayload)
      .eq("id", taskId)
      .select("id")
      .maybeSingle();

    if (error) {
      return { error: error.message };
    }
    if (!data) {
      return {
        error: "Task not found or you no longer have permission to edit it.",
      };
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
    const { error } = await auth.supabase
      .from("tasks")
      .delete()
      .eq("id", taskId);

    if (error) {
      return { error: error.message };
    }

    revalidateTaskViews(groupId);
    return { success: "Task deleted." };
  } catch {
    return { error: "Could not delete task. Please try again." };
  }
}

export async function createCategoryAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const groupId = String(formData.get("groupId") ?? "").trim() || null;
  const color = sanitizeColor(formData.get("color")) ?? "#2563EB";

  if (!name) {
    return { error: "Category name is required." };
  }
  if (name.length > 40) {
    return { error: "Category name must be 40 characters or fewer." };
  }

  try {
    const { error } = await auth.supabase.from("task_categories").insert({
      user_id: auth.user.id,
      group_id: groupId,
      name,
      color,
    });

    if (error) {
      return { error: error.message };
    }

    revalidateTaskViews(groupId);
    return { success: "Category created." };
  } catch {
    return { error: "Could not create category. Please try again." };
  }
}

export async function deleteCategoryAction(
  categoryId: string,
  groupId?: string | null
): Promise<ActionState> {
  const auth = await getAuthContext();
  if (!auth) {
    return { error: "Supabase is not configured yet." };
  }

  try {
    const { error } = await auth.supabase
      .from("task_categories")
      .delete()
      .eq("id", categoryId);

    if (error) {
      return { error: error.message };
    }

    revalidateTaskViews(groupId);
    return { success: "Category removed." };
  } catch {
    return { error: "Could not delete category. Please try again." };
  }
}
