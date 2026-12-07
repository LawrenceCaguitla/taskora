"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  LogOut,
  Mail,
  ShieldAlert,
  UserX,
} from "lucide-react";
import {
  deactivateAccountAction,
  resendVerificationAction,
  signOutAction,
} from "@/app/(auth)/actions";
import {
  updatePasswordAction,
  updatePreferencesAction,
} from "@/app/(dashboard)/settings/actions";
import { Spinner } from "@/components/loading/spinner";
import { ThemeSelector } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Separator } from "@/components/ui/separator";
import type { ActionState, DefaultView } from "@/lib/types";

const INITIAL_STATE: ActionState = {};

interface SettingsFormsProps {
  defaultView: DefaultView;
  email: string;
  emailVerified: boolean;
}

export function SettingsForms({
  defaultView,
  email,
  emailVerified,
}: SettingsFormsProps) {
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
  const [resending, startResend] = React.useTransition();
  const [verifyMsg, setVerifyMsg] = React.useState<ActionState>({});
  const [confirmDeactivate, setConfirmDeactivate] = React.useState(false);
  const [deactivating, startDeactivate] = React.useTransition();
  const [deactivateError, setDeactivateError] = React.useState<string | null>(
    null
  );

  function handleResendVerification() {
    setVerifyMsg({});
    startResend(async () => {
      const res = await resendVerificationAction();
      setVerifyMsg(res);
    });
  }

  function handleDeactivate() {
    setDeactivateError(null);
    startDeactivate(async () => {
      const res = await deactivateAccountAction();
      if (res?.error) {
        setDeactivateError(res.error);
        setConfirmDeactivate(false);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* General Preferences & Theme */}
      <Card>
        <CardHeader>
          <CardTitle>General &amp; Appearance</CardTitle>
          <CardDescription>
            Choose your default page after signing in and switch between Light,
            Dark, or System themes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground">Theme Mode</p>
              <p className="text-xs text-muted-foreground">
                Light theme is the default. Switch anytime for comfortable
                viewing.
              </p>
            </div>
            <ThemeSelector />
          </div>

          <Separator />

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
              <p
                role="status"
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
              >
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
        </CardContent>
      </Card>

      {/* Security & Password */}
      <Card>
        <CardHeader>
          <CardTitle>Security &amp; Verification</CardTitle>
          <CardDescription>
            Check email verification status, update your password, or sign out.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Email Verification Status */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-foreground">
                  Email Verification
                </p>
                {emailVerified ? (
                  <Badge
                    variant="outline"
                    className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                    Verified
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                  >
                    Pending Verification
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{email}</p>
            </div>
            {!emailVerified && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={resending}
                onClick={handleResendVerification}
              >
                {resending ? (
                  <Spinner size="sm" />
                ) : (
                  <Mail className="h-4 w-4" aria-hidden="true" />
                )}
                {resending ? "Sending..." : "Resend Verification"}
              </Button>
            )}
          </div>
          {verifyMsg.error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {verifyMsg.error}
            </p>
          )}
          {verifyMsg.success && (
            <p
              role="status"
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
            >
              {verifyMsg.success}
            </p>
          )}

          <Separator />

          {/* Change Password */}
          <form ref={passwordFormRef} action={pwAction} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>
                <PasswordInput
                  id="new-password"
                  name="password"
                  autoComplete="new-password"
                  minLength={6}
                  placeholder="At least 6 characters"
                  required
                  disabled={pwPending}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-new-password">Confirm password</Label>
                <PasswordInput
                  id="confirm-new-password"
                  name="confirmPassword"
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
              <p
                role="status"
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
              >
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

          {/* Sign Out */}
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

      {/* Account Status & Deactivation */}
      <Card className="border-amber-200/80 dark:border-amber-900/60">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert
                className="h-4 w-4 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              Account Status &amp; Deactivation
            </CardTitle>
            <Badge
              variant="outline"
              className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              Active
            </Badge>
          </div>
          <CardDescription>
            Deactivate your account instead of permanently deleting it. Your
            tasks and groups stay preserved, and you can reactivate anytime by
            signing back in.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {confirmDeactivate ? (
            <div className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-xs font-medium text-foreground">
                Are you sure you want to deactivate your account? You will be
                signed out immediately and can reactivate whenever you sign back
                in.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={deactivating}
                  onClick={handleDeactivate}
                >
                  {deactivating && <Spinner size="sm" />}
                  {deactivating ? "Deactivating..." : "Confirm Deactivation"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={deactivating}
                  onClick={() => setConfirmDeactivate(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <Link
                href="/terms"
                className="text-xs font-medium text-primary hover:underline"
              >
                View Terms and Agreements
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmDeactivate(true)}
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <UserX className="h-4 w-4" aria-hidden="true" />
                Deactivate Account
              </Button>
            </div>
          )}

          {deactivateError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {deactivateError}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
