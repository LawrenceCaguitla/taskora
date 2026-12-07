"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, Calendar, Check, RefreshCw, X } from "lucide-react";
import { Spinner } from "@/components/loading/spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDelayedLoading } from "@/hooks/use-delayed-loading";
import { useOptimisticTasks } from "@/hooks/use-optimistic-tasks";
import type { TaskItem } from "@/lib/types";
import { cn } from "@/lib/utils";

interface QuickTaskRowProps {
  task: TaskItem;
  groupName?: string | null;
  inFlight: boolean;
  onToggle: (task: TaskItem) => void;
}

export function QuickTaskRow({
  task,
  groupName,
  inFlight,
  onToggle,
}: QuickTaskRowProps) {
  const isDone = task.status === "done";

  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={isDone}
          aria-busy={inFlight}
          onClick={() => onToggle(task)}
          aria-label={`Mark "${task.title}" ${isDone ? "incomplete" : "complete"}`}
          className={cn(
            "flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isDone
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input bg-card hover:border-primary"
          )}
        >
          {isDone && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>
        <div className="min-w-0">
          <p
            className={cn(
              "truncate text-sm font-medium text-foreground transition-colors",
              isDone && "text-muted-foreground line-through"
            )}
          >
            {task.title}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {groupName && task.group_id ? (
              <Link
                href={`/groups/${task.group_id}`}
                className="font-medium text-primary hover:underline"
              >
                {groupName}
              </Link>
            ) : (
              <span>Personal</span>
            )}
            {task.due_date && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" aria-hidden="true" />
                {task.due_date}
              </span>
            )}
          </div>
        </div>
      </div>
      <Badge variant="outline" className="shrink-0 capitalize">
        {task.priority}
      </Badge>
    </li>
  );
}

interface DashboardTasksListProps {
  tasks: TaskItem[];
  groupNames: Record<string, string>;
  currentUserId: string;
}

export function DashboardTasksList({
  tasks: serverTasks,
  groupNames,
  currentUserId,
}: DashboardTasksListProps) {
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
    currentUserId,
  });

  const showSyncing = useDelayedLoading(inFlightIds.size > 0, 300);

  return (
    <div className="space-y-3">
      {lastError && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              Could not update &ldquo;{lastError.taskTitle}&rdquo;.{" "}
              {lastError.message}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retryLastError}
              className="h-7 border-destructive/30 bg-card px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Retry
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={clearError}
              aria-label="Dismiss error"
              className="h-7 w-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {showSyncing && (
        <p
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Spinner size="xs" />
          Saving update...
        </p>
      )}

      <ul className="divide-y divide-border">
        {tasks.map((task) => (
          <QuickTaskRow
            key={task.id}
            task={task}
            groupName={task.group_id ? groupNames[task.group_id] ?? null : null}
            inFlight={isTaskInFlight(task.id)}
            onToggle={(target) => void toggleTask(target)}
          />
        ))}
      </ul>
    </div>
  );
}
