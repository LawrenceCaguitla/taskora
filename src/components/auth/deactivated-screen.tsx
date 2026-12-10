"use client";

import * as React from "react";
import { LogOut, RefreshCw, ShieldAlert } from "lucide-react";
import {
  reactivateAccountAction,
  signOutAction,
} from "@/app/(auth)/actions";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Spinner } from "@/components/loading/spinner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function DeactivatedScreen({
  email,
  deactivatedAt,
}: {
  email: string;
  deactivatedAt?: string | null;
}) {
  const [error, setError] = React.useState<string | null>(null);
  const [reactivating, startReactivate] = React.useTransition();
  const [signingOut, startSignOut] = React.useTransition();

  const formattedDate = deactivatedAt
    ? new Date(deactivatedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  function handleReactivate() {
    setError(null);
    startReactivate(async () => {
      const res = await reactivateAccountAction();
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BrandLogo href="/login" />
        </div>
        <Card>
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-xl">Account Deactivated</CardTitle>
            <CardDescription>
              Your account ({email}) was deactivated
              {formattedDate ? ` on ${formattedDate}` : ""}. All of your tasks
              and groups are preserved safely.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {error}
              </p>
            )}
            <Button
              type="button"
              className="w-full"
              disabled={reactivating || signingOut}
              onClick={handleReactivate}
            >
              {reactivating ? (
                <Spinner size="sm" />
              ) : (
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              )}
              {reactivating ? "Reactivating..." : "Reactivate My Account"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={reactivating || signingOut}
              onClick={() =>
                startSignOut(async () => {
                  await signOutAction();
                })
              }
            >
              {signingOut ? (
                <Spinner size="sm" />
              ) : (
                <LogOut className="h-4 w-4" aria-hidden="true" />
              )}
              {signingOut ? "Signing out..." : "Sign out"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
