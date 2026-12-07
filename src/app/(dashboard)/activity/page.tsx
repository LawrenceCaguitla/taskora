import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckSquare,
  Clock,
  History,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Activity Log",
};

const FILTER_PLACEHOLDERS = ["All Activity", "Tasks", "Groups", "Account"];

const SUMMARY_SLOTS = [
  {
    label: "Total Events",
    caption: "Workspace timeline placeholder",
    icon: History,
  },
  {
    label: "Task Updates",
    caption: "Completions & edits placeholder",
    icon: CheckSquare,
  },
  {
    label: "Group Activity",
    caption: "Invites & role changes placeholder",
    icon: Users,
  },
];

export default function ActivityLogPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Log"
        badge="Starter Layout"
        description="Track personal task history, collaborative group milestones, and account events in one place."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard">Back to Dashboard</Link>
          </Button>
        }
      />

      {/* Summary Placeholders */}
      <section
        aria-label="Activity summary placeholders"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {SUMMARY_SLOTS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.label}
                </CardTitle>
                <Icon
                  className="h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tracking-tight text-foreground">
                  —
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.caption}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Filter Bar Placeholder */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {FILTER_PLACEHOLDERS.map((label, idx) => (
              <Badge
                key={label}
                variant={idx === 0 ? "default" : "outline"}
                className="px-3 py-1"
              >
                {label}
              </Badge>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled
            title="Activity filters will be connected in a future phase"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filter by Date
          </Button>
        </CardContent>
      </Card>

      {/* Timeline Placeholder Area */}
      {/* ponytail: starter UI only; wire dedicated activity_logs queries in a future phase */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Timeline</CardTitle>
          <CardDescription>
            Chronological workspace activity entries will appear here once
            activity logging is implemented.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/35 px-6 py-12 text-center">
            <div
              className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm"
              aria-hidden="true"
            >
              <Clock className="h-5 w-5" />
            </div>
            <Badge variant="outline" className="mb-2 bg-card">
              Reserved for Activity Feed
            </Badge>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
              This section is structured to display task creations, completions,
              group invitations, and account changes when full activity logging
              is built.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
