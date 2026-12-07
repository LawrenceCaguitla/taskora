import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  PageHeaderSkeleton,
  Skeleton,
  TaskRowSkeleton,
} from "@/components/skeletons/skeleton";

export function TaskWorkspaceSkeleton({
  withAssignee = false,
}: {
  withAssignee?: boolean;
}) {
  return (
    <div className="space-y-6">
      {/* Progress Bar Card */}
      <Card>
        <CardContent className="space-y-2.5 p-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3.5 w-10" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </CardContent>
      </Card>

      {/* Create Task Card */}
      <Card>
        <CardHeader className="pb-4">
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="space-y-1.5 sm:col-span-6">
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="space-y-1.5 sm:col-span-3">
              <Skeleton className="h-3.5 w-14" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="space-y-1.5 sm:col-span-3">
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            {withAssignee ? (
              <div className="w-full space-y-1.5 sm:max-w-xs">
                <Skeleton className="h-3.5 w-16" />
                <Skeleton className="h-10 w-full rounded-lg" />
              </div>
            ) : (
              <div />
            )}
            <Skeleton className="h-9 w-full rounded-lg sm:w-28" />
          </div>
        </CardContent>
      </Card>

      {/* Filter & Search Bar */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-7 w-12 rounded-full" />
            <Skeleton className="h-7 w-16 rounded-full" />
            <Skeleton className="h-7 w-20 rounded-full" />
            <Skeleton className="h-7 w-24 rounded-full" />
          </div>
          <Skeleton className="h-9 w-full rounded-lg sm:w-64" />
        </CardContent>
      </Card>

      {/* Task List Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, idx) => (
              <TaskRowSkeleton key={idx} />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function TasksSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading personal tasks"
      className="space-y-6"
    >
      <span className="sr-only">Loading personal tasks...</span>
      <PageHeaderSkeleton />
      <TaskWorkspaceSkeleton />
    </div>
  );
}
