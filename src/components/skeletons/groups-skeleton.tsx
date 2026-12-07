import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { PageHeaderSkeleton, Skeleton } from "@/components/skeletons/skeleton";

export function GroupsSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading groups"
      className="space-y-6"
    >
      <span className="sr-only">Loading groups...</span>

      <PageHeaderSkeleton />

      {/* Create & Join Forms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="space-y-1.5 pb-4">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <Skeleton className="h-9 w-32 rounded-lg" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="space-y-1.5 pb-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-60 max-w-full" />
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <Skeleton className="h-9 w-28 rounded-lg" />
          </CardContent>
        </Card>
      </div>

      {/* Group Cards Grid */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-36" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Card key={idx} className="flex flex-col">
              <CardHeader className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-9 w-9 rounded-lg" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-4 w-full" />
              </CardHeader>
              <CardContent className="flex-1">
                <Skeleton className="h-9 w-full rounded-lg" />
              </CardContent>
              <CardFooter className="border-t border-border pt-4">
                <Skeleton className="h-9 w-full rounded-lg" />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
