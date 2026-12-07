import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { SetupBanner } from "@/components/layout/setup-banner";
import { LoadErrorState } from "@/components/loading/load-error-state";
import { TaskWorkspace } from "@/components/tasks/task-workspace";
import { getAuthContext } from "@/lib/supabase/auth";
import type { TaskCategory, TaskItem } from "@/lib/types";

export const metadata: Metadata = {
  title: "My Tasks",
};

export default async function PersonalTasksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const auth = await getAuthContext();

  if (!auth) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Tasks"
          description="Manage your personal to-do list, priorities, categories, and custom colors."
        />
        <SetupBanner />
      </div>
    );
  }

  const [{ data: tasks, error }, { data: categories }] = await Promise.all([
    auth.supabase
      .from("tasks")
      .select("*")
      .is("group_id", null)
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .returns<TaskItem[]>(),
    auth.supabase
      .from("task_categories")
      .select("*")
      .is("group_id", null)
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: true })
      .returns<TaskCategory[]>(),
  ]);

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Tasks"
          description="Manage your personal to-do list, priorities, categories, and custom colors."
        />
        <LoadErrorState
          title="Could not load personal tasks"
          description={error.message}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Tasks"
        description="Manage your personal to-do list, priorities, categories, and custom colors."
      />
      <TaskWorkspace
        tasks={tasks ?? []}
        categories={categories ?? []}
        currentUserId={auth.user.id}
        initialSearch={q ?? ""}
        heading="Personal Tasks"
      />
    </div>
  );
}
