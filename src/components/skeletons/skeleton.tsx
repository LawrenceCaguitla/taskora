import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-md bg-slate-200/75 dark:bg-slate-800/80",
        className
      )}
      {...props}
    />
  );
}

interface PageHeaderSkeletonProps {
  withBackLink?: boolean;
  withBadge?: boolean;
  actionCount?: number;
}

export function PageHeaderSkeleton({
  withBackLink = false,
  withBadge = false,
  actionCount = 0,
}: PageHeaderSkeletonProps) {
  return (
    <div className="space-y-2">
      {withBackLink && <Skeleton className="h-4 w-28" />}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-48 sm:w-56" />
            {withBadge && <Skeleton className="h-5 w-16 rounded-full" />}
          </div>
          <Skeleton className="h-4 w-72 max-w-full sm:w-96" />
        </div>
        {actionCount > 0 && (
          <div className="flex shrink-0 items-center gap-2">
            {Array.from({ length: actionCount }).map((_, idx) => (
              <Skeleton key={idx} className="h-9 w-24 rounded-lg" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function TaskRowSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3",
        compact ? "py-3" : "py-3.5"
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Skeleton className="mt-0.5 h-5 w-5 shrink-0 rounded" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4 max-w-sm" />
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="h-4 w-20" />
            {!compact && <Skeleton className="h-4 w-24" />}
          </div>
        </div>
      </div>
      {compact ? (
        <Skeleton className="h-5 w-14 shrink-0 rounded-full" />
      ) : (
        <div className="flex shrink-0 items-center gap-1">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
        </div>
      )}
    </div>
  );
}
