"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, Check } from "lucide-react";
import { toggleTaskStatusAction } from "@/app/(dashboard)/tasks/actions";
import { Badge } from "@/components/ui/badge";
import type { TaskItem } from "@/lib/types";
import { cn } from "@/lib/utils";

interface QuickTaskRowProps {
  task: TaskItem;
  groupName?: string | null;
}

export function QuickTaskRow({ task, groupName }: QuickTaskRowProps) {
  const [pending, startTransition] = React.useTransition();
  const isDone = task.status === "done";

  function handleToggle() {
    startTransition(async () => {
      await toggleTaskStatusAction(
        task.id,
        isDone ? "todo" : "done",
        task.group_id
      );
    });
  }

  return (
    <li
      className={cn(
        "flex items-center justify-between gap-3 py-3",
        pending && "opacity-60"
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={handleToggle}
          disabled={pending}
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
              "truncate text-sm font-medium text-foreground",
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
