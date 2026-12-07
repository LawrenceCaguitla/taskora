"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/(auth)/actions";
import {
  updatePasswordAction,
  updatePreferencesAction,
} from "@/app/(dashboard)/settings/actions";
import { Spinner } from "@/components/loading/spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import type { ActionState, DefaultView } from "@/lib/types";

const INITIAL_STATE: ActionState = {};

export function SettingsForms({ defaultView }: { defaultView: DefaultView }) {
  const [prefState, prefAction, prefPending] = React.useActionState(
    updatePreferencesAction,
    INITIAL_STATE
  );
  const passwordFormRef = React.useRef<HTMLFormElement>(null);
  const [pwState, pwAction, pwPending] = React.useActionState(
    async (prev: ActionState, formData: FormData) => {
      const result = await updatePasswordAction(prev, formData);
      if (result.success) {
        passwordFormRef.current?.reset();
      }
      return result;
    },
    INITIAL_STATE
  );

  const [signingOut, startSignOut] = React.useTransition();

  return (
    <div className="space-y-6">
      {/* General Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>General Preferences</CardTitle>
          <CardDescription>
            Choose your default page after signing in and view theme settings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form action={prefAction} className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="space-y-0.5">
                <Label htmlFor="default-view">Default Landing View</Label>
                <p className="text-xs text-muted-foreground">
                  The first page opened right after signing in.
                </p>
              </div>
              <select
                id="default-view"
                name="defaultView"
                defaultValue={defaultView}
                disabled={prefPending}
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm sm:w-48"
              >
                <option value="/dashboard">Dashboard</option>
                <option value="/tasks">My Tasks</option>
                <option value="/groups">Groups</option>
              </select>
            </div>

            {prefState.error && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {prefState.error}
              </p>
            )}
            {prefState.success && (
              <p role="status" className="text-xs font-medium text-emerald-700">
                {prefState.success}
              </p>
            )}

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={prefPending}>
                {prefPending && <Spinner size="sm" />}
                {prefPending ? "Saving..." : "Save Preference"}
              </Button>
            </div>
          </form>

          <Separator />

          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground">Theme Mode</p>
              <p className="text-xs text-muted-foreground">
                Light theme is configured as the default Taskora appearance.
              </p>
            </div>
            <Badge variant="secondary" className="w-fit">
              Light (Default)
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Security & Password */}
      <Card>
        <CardHeader>
          <CardTitle>Security &amp; Session</CardTitle>
          <CardDescription>
            Update your account password or sign out of this browser session.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form ref={passwordFormRef} action={pwAction} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  placeholder="At least 6 characters"
                  required
                  disabled={pwPending}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-new-password">Confirm password</Label>
                <Input
                  id="confirm-new-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  placeholder="Re-enter new password"
                  required
                  disabled={pwPending}
                />
              </div>
            </div>

            {pwState.error && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {pwState.error}
              </p>
            )}
            {pwState.success && (
              <p role="status" className="text-xs font-medium text-emerald-700">
                {pwState.success}
              </p>
            )}

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={pwPending}>
                {pwPending && <Spinner size="sm" />}
                {pwPending ? "Updating..." : "Update Password"}
              </Button>
            </div>
          </form>

          <Separator />

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground">Sign out</p>
              <p className="text-xs text-muted-foreground">
                End your current Taskora session on this device.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={signingOut}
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
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
