"use client";

import * as React from "react";
import Link from "next/link";
import { LoadErrorState } from "@/components/loading/load-error-state";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-4">
      <LoadErrorState
        title="Something went wrong loading this page"
        description={
          error.message ||
          "An unexpected error occurred while loading your workspace. You can retry below."
        }
        onRetry={reset}
      />
      <div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard">Return to Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
