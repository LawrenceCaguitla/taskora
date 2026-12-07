"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckSquare,
  Clock,
  Search,
  User as UserIcon,
  Users,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { ActivityEntityType, ActivityLogItem } from "@/lib/types";
import { cn } from "@/lib/utils";

type FilterType = "all" | ActivityEntityType;

const FILTERS: { key: FilterType; label: string }[] = [
  { key: "all", label: "All Activity" },
  { key: "task", label: "Tasks" },
  { key: "group", label: "Groups" },
  { key: "account", label: "Account" },
];

export interface EnrichedActivity extends ActivityLogItem {
  actorName: string;
  actorInitials: string;
  groupName: string | null;
}

function formatTimestamp(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function EntityIcon({ type }: { type: ActivityEntityType }) {
  if (type === "group") {
    return <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />;
  }
  if (type === "account") {
    return (
      <UserIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
    );
  }
  return (
    <CheckSquare
      className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
      aria-hidden="true"
    />
  );
}

export function ActivityFeed({
  entries,
  currentUserId,
}: {
  entries: EnrichedActivity[];
  currentUserId: string;
}) {
  const [filter, setFilter] = React.useState<FilterType>("all");
  const [search, setSearch] = React.useState("");
  const router = useRouter();

  // Refresh feed automatically when new activity rows arrive via Realtime.
  React.useEffect(() => {
    let supabase;
    try {
      supabase = createClient();
    } catch {
      return;
    }

    const channel = supabase
      .channel(`activity-feed-${currentUserId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "activity_logs",
        },
        () => router.refresh()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId, router]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      if (filter !== "all" && item.entity_type !== filter) return false;
      if (
        q &&
        !item.summary.toLowerCase().includes(q) &&
        !item.actorName.toLowerCase().includes(q) &&
        !(item.groupName?.toLowerCase().includes(q) ?? false)
      ) {
        return false;
      }
      return true;
    });
  }, [entries, filter, search]);

  return (
    <div className="space-y-6">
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
              placeholder="Search activity..."
              aria-label="Search activity"
              className="h-9 pl-8 text-xs"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div className="space-y-1">
            <CardTitle className="text-base">Timeline</CardTitle>
            <CardDescription>
              Live chronological record of task, group, and account events.
            </CardDescription>
          </div>
          <Badge variant="secondary">
            {filtered.length} {filtered.length === 1 ? "event" : "events"}
          </Badge>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
              <div
                className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm"
                aria-hidden="true"
              >
                <Clock className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-foreground">
                No activity recorded yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {entries.length === 0
                  ? "Create or complete a task, update your profile, or collaborate in a group to see live events appear here."
                  : "Try switching filters or clearing your search."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {filtered.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 py-3.5"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <Avatar className="mt-0.5 h-8 w-8">
                      <AvatarFallback>{item.actorInitials}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm text-foreground">
                        <span className="font-semibold">
                          {item.user_id === currentUserId
                            ? "You"
                            : item.actorName}
                        </span>{" "}
                        <span className="text-muted-foreground">
                          {item.summary}
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1 capitalize">
                          <EntityIcon type={item.entity_type} />
                          {item.entity_type}
                        </span>
                        {item.group_id && item.groupName && (
                          <Link
                            href={`/groups/${item.group_id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {item.groupName}
                          </Link>
                        )}
                        <span>· {formatTimestamp(item.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <Badge variant="outline" className="shrink-0 capitalize">
                    {item.action.replace("_", " ")}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
