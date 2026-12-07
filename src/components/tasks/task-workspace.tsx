"use client";

import * as React from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  User as UserIcon,
  X,
} from "lucide-react";
import {
  createTaskAction,
  deleteTaskAction,
  updateTaskAction,
} from "@/app/(dashboard)/tasks/actions";
import { Spinner } from "@/components/loading/spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDelayedLoading } from "@/hooks/use-delayed-loading";
import { useOptimisticTasks } from "@/hooks/use-optimistic-tasks";
import type {
  ActionState,
  GroupMemberWithProfile,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type FilterKey = "all" | "today" | "upcoming" | "completed";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "today", label: "Today" },
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
];

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  high: "border-red-200 bg-red-50 text-red-700",
  medium: "border-amber-200 bg-amber-50 text-amber-800",
  low: "border-slate-200 bg-slate-100 text-slate-700",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

function getTodayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

function formatCompletedTime(iso?: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

interface TaskWorkspaceProps {
  tasks: TaskItem[];
  groupId?: string;
  currentUserId?: string;
  members?: GroupMemberWithProfile[];
  initialSearch?: string;
  heading?: string;
}

const INITIAL_ACTION: ActionState = {};

export function TaskWorkspace({
  tasks: serverTasks,
  groupId,
  currentUserId,
  members = [],
  initialSearch = "",
  heading = "Tasks",
}: TaskWorkspaceProps) {
  const [filter, setFilter] = React.useState<FilterKey>("all");
  const [search, setSearch] = React.useState(initialSearch);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [deletingIds, setDeletingIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const deletingRef = React.useRef<Set<string>>(new Set());

  const {
    tasks,
    inFlightIds,
    isTaskInFlight,
    toggleTask,
    lastError,
    retryLastError,
    clearError,
  } = useOptimisticTasks({
    tasks: serverTasks,
    groupId,
    currentUserId,
  });

  // Only show subtle "Syncing..." badge in header if background updates take > 300ms.
  const showSyncingHint = useDelayedLoading(inFlightIds.size > 0, 300);

  const createFormRef = React.useRef<HTMLFormElement>(null);
  const [createState, createAction, isCreating] = React.useActionState(
    async (prev: ActionState, formData: FormData) => {
      const result = await createTaskAction(prev, formData);
      if (result.success) {
        createFormRef.current?.reset();
      }
      return result;
    },
    INITIAL_ACTION
  );

  const [editState, editAction, isEditing] = React.useActionState(
    async (prev: ActionState, formData: FormData) => {
      const result = await updateTaskAction(prev, formData);
      if (result.success) {
        setEditingId(null);
      }
      return result;
    },
    INITIAL_ACTION
  );

  const today = getTodayIso();
  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.status === "done").length;
  const completionPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const memberNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) {
      map.set(
        m.user_id,
        m.profile?.full_name || m.profile?.email || "Team Member"
      );
    }
    return map;
  }, [members]);

  const filteredTasks = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (q && !task.title.toLowerCase().includes(q)) {
        return false;
      }
      if (filter === "completed") return task.status === "done";
      if (filter === "today") {
        return task.status !== "done" && task.due_date === today;
      }
      if (filter === "upcoming") {
        return (
          task.status !== "done" &&
          task.due_date !== null &&
          task.due_date >= today
        );
      }
      return true;
    });
  }, [tasks, filter, search, today]);

  async function handleDelete(task: TaskItem) {
    if (deletingRef.current.has(task.id) || isTaskInFlight(task.id)) return;
    setDeleteError(null);
    deletingRef.current.add(task.id);
    setDeletingIds(new Set(deletingRef.current));

    try {
      const res = await deleteTaskAction(task.id, groupId);
      if (res?.error) {
        setDeleteError(`Could not delete "${task.title}": ${res.error}`);
      }
    } catch {
      setDeleteError(
        `Could not delete "${task.title}". Check your connection and try again.`
      );
    } finally {
      deletingRef.current.delete(task.id);
      setDeletingIds(new Set(deletingRef.current));
    }
  }

  return (
    <div className="space-y-6">
      {/* Progress Overview Bar (updates immediately with optimistic toggles) */}
      {totalCount > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">
                Progress: {completedCount} of {totalCount} completed
              </span>
              <span className="font-semibold text-primary">
                {completionPct}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={completionPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${heading} completion progress`}
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Task Card */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Add a New Task</CardTitle>
        </CardHeader>
        <CardContent>
          <form ref={createFormRef} action={createAction} className="space-y-4">
            {groupId && <input type="hidden" name="groupId" value={groupId} />}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="space-y-1.5 sm:col-span-6">
                <Label htmlFor={`task-title-${groupId ?? "personal"}`}>
                  Task title
                </Label>
                <Input
                  id={`task-title-${groupId ?? "personal"}`}
                  name="title"
                  placeholder="What needs to get done?"
                  required
                  maxLength={200}
                  disabled={isCreating}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor={`task-priority-${groupId ?? "personal"}`}>
                  Priority
                </Label>
                <select
                  id={`task-priority-${groupId ?? "personal"}`}
                  name="priority"
                  defaultValue="medium"
                  disabled={isCreating}
                  className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor={`task-due-${groupId ?? "personal"}`}>
                  Due date
                </Label>
                <Input
                  id={`task-due-${groupId ?? "personal"}`}
                  name="dueDate"
                  type="date"
                  disabled={isCreating}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              {groupId && members.length > 0 ? (
                <div className="w-full space-y-1.5 sm:max-w-xs">
                  <Label htmlFor={`task-assignee-${groupId}`}>Assign to</Label>
                  <select
                    id={`task-assignee-${groupId}`}
                    name="assignedTo"
                    defaultValue=""
                    disabled={isCreating}
                    className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">Unassigned</option>
                    {members.map((member) => (
                      <option key={member.user_id} value={member.user_id}>
                        {member.profile?.full_name ||
                          member.profile?.email ||
                          "Member"}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div />
              )}

              <Button
                type="submit"
                size="sm"
                className="w-full sm:w-auto"
                disabled={isCreating}
              >
                {isCreating ? (
                  <>
                    <Spinner size="sm" />
                    Adding...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Task
                  </>
                )}
              </Button>
            </div>

            {createState.error && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {createState.error}
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Filter & Search Bar */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  filter === item.key
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Filter ${heading.toLowerCase()}...`}
              aria-label={`Filter ${heading}`}
              className="h-9 pl-8 text-xs"
            />
          </div>
        </CardContent>
      </Card>

      {/* Optimistic Update Rollback & Retry Error Banner */}
      {lastError && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-medium">
                Could not update &ldquo;{lastError.taskTitle}&rdquo; — previous
                state restored.
              </p>
              <p className="mt-0.5 text-xs text-destructive/90">
                {lastError.message}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retryLastError}
              className="border-destructive/30 bg-card text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={clearError}
              aria-label="Dismiss error"
              className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {deleteError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>{deleteError}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setDeleteError(null)}
            aria-label="Dismiss delete error"
            className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}

      {/* Task List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div className="flex items-center gap-2.5">
            <CardTitle className="text-base">{heading}</CardTitle>
            {showSyncingHint && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <Spinner size="xs" />
                Saving...
              </span>
            )}
          </div>
          <Badge variant="secondary">
            {filteredTasks.length}{" "}
            {filteredTasks.length === 1 ? "task" : "tasks"}
          </Badge>
        </CardHeader>
        <CardContent>
          {filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
              <div
                className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm"
                aria-hidden="true"
              >
                <CheckSquare className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-foreground">
                No tasks to show
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {tasks.length === 0
                  ? "Use the form above to add your first task."
                  : "Try switching filters or clearing your search query."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {filteredTasks.map((task) => {
                const isDone = task.status === "done";
                const isOverdue =
                  !isDone && task.due_date !== null && task.due_date < today;
                const isTogglePending = isTaskInFlight(task.id);
                const isDeleting = deletingIds.has(task.id);
                const assigneeName = task.assigned_to
                  ? memberNameById.get(task.assigned_to)
                  : null;
                const completedByName = isDone
                  ? task.completed_by === currentUserId
                    ? "You"
                    : task.completed_by
                      ? memberNameById.get(task.completed_by) ?? "Teammate"
                      : null
                  : null;
                const completedWhen = isDone
                  ? formatCompletedTime(task.completed_at)
                  : "";

                if (editingId === task.id) {
                  return (
                    <li key={task.id} className="py-4">
                      <form action={editAction} className="space-y-3">
                        <input type="hidden" name="taskId" value={task.id} />
                        {groupId && (
                          <input type="hidden" name="groupId" value={groupId} />
                        )}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                          <div className="sm:col-span-5">
                            <Input
                              name="title"
                              defaultValue={task.title}
                              required
                              maxLength={200}
                              aria-label="Edit task title"
                              disabled={isEditing}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <select
                              name="status"
                              defaultValue={task.status}
                              aria-label="Edit status"
                              disabled={isEditing}
                              className="flex h-10 w-full rounded-lg border border-input bg-card px-2.5 text-xs"
                            >
                              <option value="todo">To Do</option>
                              <option value="in_progress">In Progress</option>
                              <option value="done">Done</option>
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <select
                              name="priority"
                              defaultValue={task.priority}
                              aria-label="Edit priority"
                              disabled={isEditing}
                              className="flex h-10 w-full rounded-lg border border-input bg-card px-2.5 text-xs"
                            >
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                            </select>
                          </div>
                          <div className="sm:col-span-3">
                            <Input
                              name="dueDate"
                              type="date"
                              defaultValue={task.due_date ?? ""}
                              aria-label="Edit due date"
                              disabled={isEditing}
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {groupId && members.length > 0 ? (
                            <select
                              name="assignedTo"
                              defaultValue={task.assigned_to ?? ""}
                              aria-label="Edit assignee"
                              disabled={isEditing}
                              className="flex h-9 rounded-lg border border-input bg-card px-2.5 text-xs"
                            >
                              <option value="">Unassigned</option>
                              {members.map((member) => (
                                <option
                                  key={member.user_id}
                                  value={member.user_id}
                                >
                                  {member.profile?.full_name ||
                                    member.profile?.email ||
                                    "Member"}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <div />
                          )}

                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isEditing}
                              onClick={() => setEditingId(null)}
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancel
                            </Button>
                            <Button
                              type="submit"
                              size="sm"
                              disabled={isEditing}
                            >
                              {isEditing ? (
                                <>
                                  <Spinner size="xs" />
                                  Saving...
                                </>
                              ) : (
                                "Save"
                              )}
                            </Button>
                          </div>
                        </div>
                        {editState.error && (
                          <p
                            role="alert"
                            className="text-xs font-medium text-destructive"
                          >
                            {editState.error}
                          </p>
                        )}
                      </form>
                    </li>
                  );
                }

                return (
                  <li
                    key={task.id}
                    className={cn(
                      "flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between",
                      isDeleting && "opacity-50"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        aria-busy={isTogglePending}
                        onClick={() => void toggleTask(task)}
                        disabled={isDeleting}
                        aria-label={
                          isDone
                            ? `Mark "${task.title}" incomplete`
                            : `Mark "${task.title}" complete`
                        }
                        className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isDone
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-card hover:border-primary"
                        )}
                      >
                        {isDone && (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>

                      <div className="min-w-0 space-y-1.5">
                        <p
                          className={cn(
                            "text-sm font-medium leading-snug text-foreground transition-colors",
                            isDone && "text-muted-foreground line-through"
                          )}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className={PRIORITY_STYLES[task.priority]}
                          >
                            {task.priority}
                          </Badge>
                          {task.status === "in_progress" && (
                            <Badge variant="default">
                              {STATUS_LABELS[task.status]}
                            </Badge>
                          )}
                          {task.due_date && (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 text-xs",
                                isOverdue
                                  ? "font-medium text-destructive"
                                  : "text-muted-foreground"
                              )}
                            >
                              <Calendar
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              {task.due_date}
                              {isOverdue && " (overdue)"}
                            </span>
                          )}
                          {assigneeName && (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <UserIcon
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              {assigneeName}
                            </span>
                          )}
                          {isDone && (completedByName || completedWhen) && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              <CheckCircle2
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              Completed
                              {completedByName ? ` by ${completedByName}` : ""}
                              {completedWhen ? ` · ${completedWhen}` : ""}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingId(task.id)}
                        disabled={isDeleting || isTogglePending}
                        aria-label={`Edit "${task.title}"`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => void handleDelete(task)}
                        disabled={isDeleting || isTogglePending}
                        aria-label={`Delete "${task.title}"`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        {isDeleting ? (
                          <Spinner size="sm" />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
