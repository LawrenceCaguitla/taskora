import type { TaskItem, TaskStatus } from "@/lib/types";

export interface OptimisticTaskPatch {
  status: TaskStatus;
  completed_by: string | null;
  completed_at: string | null;
  appliedAt: number;
}

const RECONCILE_GRACE_MS = 2_500;

export function getNextToggleStatus(current: TaskStatus): TaskStatus {
  return current === "done" ? "todo" : "done";
}

export function buildTogglePatch(
  targetStatus: TaskStatus,
  currentUserId?: string,
  nowMs: number = Date.now()
): OptimisticTaskPatch {
  if (targetStatus === "done") {
    return {
      status: "done",
      completed_by: currentUserId ?? null,
      completed_at: new Date(nowMs).toISOString(),
      appliedAt: nowMs,
    };
  }
  return {
    status: targetStatus,
    completed_by: null,
    completed_at: null,
    appliedAt: nowMs,
  };
}

export function mergeOptimisticTasks(
  serverTasks: TaskItem[],
  overrides: Record<string, OptimisticTaskPatch>
): TaskItem[] {
  if (Object.keys(overrides).length === 0) return serverTasks;

  return serverTasks.map((task) => {
    const patch = overrides[task.id];
    if (!patch) return task;
    return {
      ...task,
      status: patch.status,
      completed_by: patch.completed_by,
      completed_at: patch.completed_at,
    };
  });
}

// Reconcile local optimistic patches with newly received server tasks without
// disturbing in-flight updates or flickering on out-of-order revalidations.
export function reconcileOverrides(
  serverTasks: TaskItem[],
  overrides: Record<string, OptimisticTaskPatch>,
  inFlightIds: ReadonlySet<string>,
  nowMs: number = Date.now()
): Record<string, OptimisticTaskPatch> {
  const entries = Object.entries(overrides);
  if (entries.length === 0) return overrides;

  const taskById = new Map(serverTasks.map((t) => [t.id, t]));
  const next: Record<string, OptimisticTaskPatch> = {};
  let changed = false;

  for (const [taskId, patch] of entries) {
    if (inFlightIds.has(taskId)) {
      next[taskId] = patch;
      continue;
    }

    const serverTask = taskById.get(taskId);
    if (!serverTask || serverTask.status === patch.status) {
      changed = true;
      continue;
    }

    if (nowMs - patch.appliedAt < RECONCILE_GRACE_MS) {
      next[taskId] = patch;
      continue;
    }

    changed = true;
  }

  return changed ? next : overrides;
}
