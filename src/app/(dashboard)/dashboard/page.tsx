import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  ListTodo,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { SetupBanner } from "@/components/layout/setup-banner";
import { LoadErrorState } from "@/components/loading/load-error-state";
import { DashboardTasksList } from "@/components/tasks/quick-task-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthContext } from "@/lib/supabase/auth";
import type { GroupRecord, TaskItem } from "@/lib/types";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const auth = await getAuthContext();

  if (!auth) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Dashboard"
          description="Overview of your personal tasks, collaborative groups, and recent workspace updates."
        />
        <SetupBanner />
      </div>
    );
  }

  const [
    { data: tasksData, error: tasksError },
    { data: groupsData, error: groupsError },
  ] = await Promise.all([
    auth.supabase
      .from("tasks")
      .select("*")
      .order("updated_at", { ascending: false })
      .returns<TaskItem[]>(),
    auth.supabase
      .from("groups")
      .select("*")
      .order("created_at", { ascending: false })
      .returns<GroupRecord[]>(),
  ]);

  if (tasksError || groupsError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${auth.profile.full_name.split(" ")[0] || "there"}`}
          description="Overview of your personal tasks, collaborative groups, and recent workspace updates."
        />
        <LoadErrorState
          title="Could not load your dashboard"
          description={
            tasksError?.message ||
            groupsError?.message ||
            "Please check your connection and try again."
          }
        />
      </div>
    );
  }

  const tasks = tasksData ?? [];
  const groups = groupsData ?? [];
  const groupNameMap = new Map(groups.map((g) => [g.id, g.name]));
  const groupNamesRecord = Object.fromEntries(groups.map((g) => [g.id, g.name]));

  const today = new Date().toISOString().slice(0, 10);
  const openTasks = tasks.filter((t) => t.status !== "done");
  const dueTodayCount = openTasks.filter((t) => t.due_date === today).length;
  const completedCount = tasks.filter((t) => t.status === "done").length;

  const upcomingTasks = [...openTasks]
    .sort((a, b) => {
      if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
      if (a.due_date) return -1;
      if (b.due_date) return 1;
      return b.created_at.localeCompare(a.created_at);
    })
    .slice(0, 6);

  const recentTasks = tasks.slice(0, 5);

  const summaryCards = [
    {
      label: "Open Tasks",
      value: openTasks.length,
      icon: ListTodo,
      caption: "Personal & shared",
    },
    {
      label: "Due Today",
      value: dueTodayCount,
      icon: CalendarClock,
      caption: today,
    },
    {
      label: "Active Groups",
      value: groups.length,
      icon: Users,
      caption: "Collaborative spaces",
    },
    {
      label: "Completed",
      value: completedCount,
      icon: CheckCircle2,
      caption: "Finished tasks",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${auth.profile.full_name.split(" ")[0] || "there"}`}
        description="Overview of your personal tasks, collaborative groups, and recent workspace updates."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/groups">Groups</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/tasks">My Tasks</Link>
            </Button>
          </div>
        }
      />

      {/* Live Summary Metrics */}
      <section
        aria-label="Workspace metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {card.label}
                </CardTitle>
                <Icon
                  className="h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tracking-tight text-foreground">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {card.caption}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming Tasks */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div className="space-y-1">
              <CardTitle>Upcoming Tasks</CardTitle>
              <CardDescription>
                Open tasks across your personal list and groups.
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/tasks">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {upcomingTasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
                <p className="text-sm font-medium text-foreground">
                  All caught up!
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Add a personal task or open a group to start collaborating.
                </p>
              </div>
            ) : (
              <DashboardTasksList
                tasks={upcomingTasks}
                groupNames={groupNamesRecord}
                currentUserId={auth.user.id}
              />
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Recent Activity</CardTitle>
              <Activity
                className="h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <CardDescription>Latest updates across your tasks.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentTasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-10 text-center text-xs text-muted-foreground">
                Activity will show up here as you and your teammates update
                tasks.
              </div>
            ) : (
              <ul className="space-y-3">
                {recentTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {task.title}
                      </p>
                      <p className="text-muted-foreground">
                        {task.group_id
                          ? groupNameMap.get(task.group_id) ?? "Group"
                          : "Personal"}
                      </p>
                    </div>
                    <Badge
                      variant={task.status === "done" ? "default" : "outline"}
                      className="shrink-0"
                    >
                      {task.status === "done"
                        ? "Done"
                        : task.status === "in_progress"
                          ? "In Progress"
                          : "Open"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Groups Overview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div className="space-y-1">
            <CardTitle>Your Groups</CardTitle>
            <CardDescription>
              Jump directly into a shared workspace.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/groups">Manage Groups</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {groups.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 px-6 py-8 text-center">
              <p className="text-sm font-medium text-foreground">
                No groups yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Create a group or join one with an invite code to collaborate
                with others.
              </p>
              <Button size="sm" className="mt-4" asChild>
                <Link href="/groups">Create or Join a Group</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {groups.slice(0, 6).map((group) => (
                <Link
                  key={group.id}
                  href={`/groups/${group.id}`}
                  className="group flex flex-col justify-between rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-primary/40 hover:bg-card"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <FolderKanban className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="pt-1 font-semibold text-foreground">
                      {group.name}
                    </p>
                    {group.description && (
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {group.description}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
