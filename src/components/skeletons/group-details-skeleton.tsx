import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PageHeaderSkeleton, Skeleton } from "@/components/skeletons/skeleton";
import { TaskWorkspaceSkeleton } from "@/components/skeletons/tasks-skeleton";

export function GroupDetailsSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading group details"
      className="space-y-6"
    >
      <span className="sr-only">Loading group details...</span>

      <PageHeaderSkeleton withBackLink withBadge />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TaskWorkspaceSkeleton withAssignee />
        </div>

        <div className="space-y-6">
          {/* Invite Teammates Card */}
          <Card>
            <CardHeader className="space-y-1.5 pb-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </CardContent>
          </Card>

          {/* Members Card */}
          <Card>
            <CardHeader className="space-y-1.5 pb-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-8 rounded-full" />
              </div>
              <Skeleton className="h-4 w-48 max-w-full" />
            </CardHeader>
            <CardContent className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-3 w-36" />
                    </div>
                  </div>
                  <Skeleton className="h-5 w-14 shrink-0 rounded-full" />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Group Controls Card */}
          <Card>
            <CardHeader className="space-y-1.5 pb-3">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-4 w-48 max-w-full" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-9 w-full rounded-lg" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
