"use client";

import * as React from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  User as UserIcon,
  X,
} from "lucide-react";
import {
  createCategoryAction,
  createTaskAction,
  deleteCategoryAction,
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
  TaskCategory,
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

const COLOR_SWATCHES = [
  { label: "Blue", hex: "#2563EB" },
  { label: "Emerald", hex: "#10B981" },
  { label: "Violet", hex: "#8B5CF6" },
  { label: "Amber", hex: "#F59E0B" },
  { label: "Rose", hex: "#F43F5E" },
  { label: "Cyan", hex: "#06B6D4" },
];

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  high: "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300",
  medium:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300",
  low: "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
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

function ColorSwatchPicker({
  name,
  value,
  onChange,
  allowNone = true,
  disabled = false,
}: {
  name: string;
  value: string;
  onChange: (hex: string) => void;
  allowNone?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <input type="hidden" name={name} value={value} />
      {allowNone && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange("")}
          title="Default / category color"
          aria-label="No custom color"
          aria-pressed={value === ""}
          className={cn(
            "flex h-6 items-center rounded-full border px-2 text-[11px] font-medium transition-colors",
            value === ""
              ? "border-primary bg-primary/10 text-primary"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          )}
        >
          Auto
        </button>
      )}
      {COLOR_SWATCHES.map((swatch) => {
        const selected = value.toUpperCase() === swatch.hex;
        return (
          <button
            key={swatch.hex}
            type="button"
            disabled={disabled}
            onClick={() => onChange(swatch.hex)}
            title={swatch.label}
            aria-label={`Select ${swatch.label} color`}
            aria-pressed={selected}
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded-full border transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "scale-110 border-foreground ring-2 ring-ring/40"
                : "border-black/10 hover:scale-105"
            )}
            style={{ backgroundColor: swatch.hex }}
          >
            {selected && (
              <Check className="h-3 w-3 text-white" aria-hidden="true" />
            )}
          </button>
        );
      })}
      <label
        title="Pick custom hex color"
        className="relative inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2 text-[11px] text-muted-foreground hover:text-foreground"
      >
        <Palette className="h-3 w-3" aria-hidden="true" />
        <span>Custom</span>
        <input
          type="color"
          disabled={disabled}
          value={value || "#2563EB"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label="Custom color picker"
          className="sr-only"
        />
      </label>
    </div>
  );
}

interface TaskWorkspaceProps {
  tasks: TaskItem[];
  categories?: TaskCategory[];
  groupId?: string;
  currentUserId?: string;
  members?: GroupMemberWithProfile[];
  initialSearch?: string;
  heading?: string;
}

const INITIAL_ACTION: ActionState = {};

export function TaskWorkspace({
  tasks: serverTasks,
  categories = [],
  groupId,
  currentUserId,
  members = [],
  initialSearch = "",
  heading = "Tasks",
}: TaskWorkspaceProps) {
  const [filter, setFilter] = React.useState<FilterKey>("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [search, setSearch] = React.useState(initialSearch);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editColor, setEditColor] = React.useState<string>("");
  const [createColor, setCreateColor] = React.useState<string>("");
  const [showNewCategory, setShowNewCategory] = React.useState(false);
  const [newCategoryColor, setNewCategoryColor] = React.useState("#2563EB");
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

  const showSyncingHint = useDelayedLoading(inFlightIds.size > 0, 300);

  const createFormRef = React.useRef<HTMLFormElement>(null);
  const [createState, createAction, isCreating] = React.useActionState(
    async (prev: ActionState, formData: FormData) => {
      const result = await createTaskAction(prev, formData);
      if (result.success) {
        createFormRef.current?.reset();
        setCreateColor("");
      }
      return result;
    },
    INITIAL_ACTION
  );

  const categoryFormRef = React.useRef<HTMLFormElement>(null);
  const [categoryState, categoryAction, isCreatingCategory] =
    React.useActionState(async (prev: ActionState, formData: FormData) => {
      const result = await createCategoryAction(prev, formData);
      if (result.success) {
        categoryFormRef.current?.reset();
        setShowNewCategory(false);
      }
      return result;
    }, INITIAL_ACTION);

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

  const categoryById = React.useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filteredTasks = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (q && !task.title.toLowerCase().includes(q)) {
        return false;
      }
      if (categoryFilter !== "all" && task.category_id !== categoryFilter) {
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
  }, [tasks, filter, categoryFilter, search, today]);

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

  async function handleDeleteCategory(categoryId: string) {
    if (categoryFilter === categoryId) {
      setCategoryFilter("all");
    }
    const res = await deleteCategoryAction(categoryId, groupId);
    if (res?.error) {
      setDeleteError(res.error);
    }
  }

  return (
    <div className="space-y-6">
      {/* Progress Overview Bar */}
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

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="space-y-1.5 sm:col-span-4">
                <Label htmlFor={`task-category-${groupId ?? "personal"}`}>
                  Category
                </Label>
                <select
                  id={`task-category-${groupId ?? "personal"}`}
                  name="categoryId"
                  defaultValue=""
                  disabled={isCreating}
                  className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">No category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {groupId && members.length > 0 && (
                <div className="space-y-1.5 sm:col-span-4">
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
              )}

              <div
                className={cn(
                  "space-y-1.5",
                  groupId && members.length > 0
                    ? "sm:col-span-4"
                    : "sm:col-span-8"
                )}
              >
                <Label>Task color</Label>
                <div className="flex min-h-10 items-center">
                  <ColorSwatchPicker
                    name="color"
                    value={createColor}
                    onChange={setCreateColor}
                    disabled={isCreating}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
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

      {/* Categories & Filters Card */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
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
          </div>

          {/* Categories Strip */}
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <Tag className="h-3 w-3" aria-hidden="true" />
              Categories:
            </span>
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
                categoryFilter === "all"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              All
            </button>
            {categories.map((cat) => {
              const selected = categoryFilter === cat.id;
              return (
                <span
                  key={cat.id}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border pl-2.5 pr-1 py-0.5 text-xs font-medium transition-colors",
                    selected
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground"
                  )}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCategoryFilter(selected ? "all" : cat.id)
                    }
                    className="inline-flex items-center gap-1.5 hover:text-foreground"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    {cat.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCategory(cat.id)}
                    aria-label={`Delete category ${cat.name}`}
                    className="rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-destructive"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              );
            })}
            <button
              type="button"
              onClick={() => setShowNewCategory((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              New Category
            </button>
          </div>

          {showNewCategory && (
            <form
              ref={categoryFormRef}
              action={categoryAction}
              className="space-y-3 rounded-lg border border-border bg-muted/40 p-3"
            >
              {groupId && (
                <input type="hidden" name="groupId" value={groupId} />
              )}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Input
                  name="name"
                  placeholder="Category name (e.g. School, Urgent, Design)"
                  required
                  maxLength={40}
                  disabled={isCreatingCategory}
                  className="h-9 sm:max-w-xs"
                />
                <ColorSwatchPicker
                  name="color"
                  value={newCategoryColor}
                  onChange={setNewCategoryColor}
                  allowNone={false}
                  disabled={isCreatingCategory}
                />
                <div className="flex items-center gap-1.5 sm:ml-auto">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowNewCategory(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isCreatingCategory}
                  >
                    {isCreatingCategory && <Spinner size="xs" />}
                    Add
                  </Button>
                </div>
              </div>
              {categoryState.error && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {categoryState.error}
                </p>
              )}
            </form>
          )}
        </CardContent>
      </Card>

      {/* Optimistic Update Rollback & Retry Error Banner */}
      {lastError && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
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
                  : "Try switching filters, categories, or clearing your search query."}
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
                const category = task.category_id
                  ? categoryById.get(task.category_id)
                  : null;
                const accentColor = task.color || category?.color || null;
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

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              name="categoryId"
                              defaultValue={task.category_id ?? ""}
                              aria-label="Edit category"
                              disabled={isEditing}
                              className="flex h-9 rounded-lg border border-input bg-card px-2.5 text-xs"
                            >
                              <option value="">No category</option>
                              {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.name}
                                </option>
                              ))}
                            </select>

                            {groupId && members.length > 0 && (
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
                            )}

                            <ColorSwatchPicker
                              name="color"
                              value={editColor}
                              onChange={setEditColor}
                              disabled={isEditing}
                            />
                          </div>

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
                      {accentColor && (
                        <span
                          aria-hidden="true"
                          className="mt-0.5 h-10 w-1 shrink-0 rounded-full"
                          style={{ backgroundColor: accentColor }}
                        />
                      )}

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
                          {category && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-foreground">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: category.color }}
                                aria-hidden="true"
                              />
                              {category.name}
                            </span>
                          )}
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
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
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
                        onClick={() => {
                          setEditingId(task.id);
                          setEditColor(task.color ?? "");
                        }}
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
