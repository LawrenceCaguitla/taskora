"use client";

import * as React from "react";
import { toggleTaskStatusAction } from "@/app/(dashboard)/tasks/actions";
import {
  buildTogglePatch,
  getNextToggleStatus,
  mergeOptimisticTasks,
  reconcileOverrides,
  type OptimisticTaskPatch,
} from "@/lib/task-optimistic";
import type { TaskItem, TaskStatus } from "@/lib/types";

export interface OptimisticTaskError {
  taskId: string;
  taskTitle: string;
  targetStatus: TaskStatus;
  groupId?: string | null;
  message: string;
}

interface UseOptimisticTasksOptions {
  tasks: TaskItem[];
  groupId?: string;
  currentUserId?: string;
}

export function useOptimisticTasks({
  tasks,
  groupId,
  currentUserId,
}: UseOptimisticTasksOptions) {
  const [overrides, setOverrides] = React.useState<
    Record<string, OptimisticTaskPatch>
  >({});
  const [inFlightIds, setInFlightIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const [lastError, setLastError] = React.useState<OptimisticTaskError | null>(
    null
  );

  // Synchronous ref lock prevents rapid double-clicks from dispatching duplicate requests.
  const inFlightRef = React.useRef<Set<string>>(new Set());

  // Reconcile optimistic patches whenever server tasks refresh.
  React.useEffect(() => {
    setOverrides((prev) => reconcileOverrides(tasks, prev, inFlightRef.current));
  }, [tasks]);

  const optimisticTasks = React.useMemo(
    () => mergeOptimisticTasks(tasks, overrides),
    [tasks, overrides]
  );

  const setTaskInFlight = React.useCallback((taskId: string, active: boolean) => {
    if (active) {
      inFlightRef.current.add(taskId);
    } else {
      inFlightRef.current.delete(taskId);
    }
    setInFlightIds(new Set(inFlightRef.current));
  }, []);

  const toggleTask = React.useCallback(
    async (task: TaskItem, explicitTargetStatus?: TaskStatus) => {
      // Prevent duplicate or conflicting in-flight requests for the same task.
      if (inFlightRef.current.has(task.id)) {
        return;
      }

      const targetStatus =
        explicitTargetStatus ?? getNextToggleStatus(task.status);
      const targetGroupId = task.group_id ?? groupId ?? null;
      const patch = buildTogglePatch(targetStatus, currentUserId);

      // Clear error if retrying or updating the task that previously failed.
      setLastError((prev) => (prev?.taskId === task.id ? null : prev));

      // Apply visual update immediately before awaiting the server.
      setTaskInFlight(task.id, true);
      setOverrides((prev) => ({
        ...prev,
        [task.id]: patch,
      }));

      try {
        const result = await toggleTaskStatusAction(
          task.id,
          targetStatus,
          targetGroupId
        );

        if (result?.error) {
          // Roll back immediately to the previous server state.
          setOverrides((prev) => {
            const next = { ...prev };
            delete next[task.id];
            return next;
          });
          setLastError({
            taskId: task.id,
            taskTitle: task.title,
            targetStatus,
            groupId: targetGroupId,
            message: result.error,
          });
        }
      } catch {
        // Network or unexpected failure: roll back and let the user retry.
        setOverrides((prev) => {
          const next = { ...prev };
          delete next[task.id];
          return next;
        });
        setLastError({
          taskId: task.id,
          taskTitle: task.title,
          targetStatus,
          groupId: targetGroupId,
          message:
            "Could not reach the server to update this task. Check your connection and try again.",
        });
      } finally {
        setTaskInFlight(task.id, false);
      }
    },
    [currentUserId, groupId, setTaskInFlight]
  );

  const retryLastError = React.useCallback(() => {
    if (!lastError) return;
    const task = optimisticTasks.find((t) => t.id === lastError.taskId);
    if (!task) {
      setLastError(null);
      return;
    }
    void toggleTask(task, lastError.targetStatus);
  }, [lastError, optimisticTasks, toggleTask]);

  const clearError = React.useCallback(() => {
    setLastError(null);
  }, []);

  return {
    tasks: optimisticTasks,
    inFlightIds,
    isTaskInFlight: (taskId: string) => inFlightIds.has(taskId),
    toggleTask,
    lastError,
    retryLastError,
    clearError,
  };
}
