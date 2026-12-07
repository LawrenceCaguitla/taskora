"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Spinner } from "@/components/loading/spinner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface LoadErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function LoadErrorState({
  title = "Unable to load data",
  description = "Something went wrong while fetching your workspace data. Please try again.",
  onRetry,
}: LoadErrorStateProps) {
  const router = useRouter();
  const [retrying, startTransition] = React.useTransition();

  function handleRetry() {
    if (onRetry) {
      onRetry();
      return;
    }
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <Card className="border-destructive/30">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2 text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <CardTitle className="text-base">{title}</CardTitle>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={retrying}
          onClick={handleRetry}
        >
          {retrying ? (
            <>
              <Spinner size="xs" />
              Retrying...
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
