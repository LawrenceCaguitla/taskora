"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Lock } from "lucide-react";
import {
  forgotPasswordAction,
  resetPasswordAction,
} from "@/app/(auth)/actions";
import { Spinner } from "@/components/loading/spinner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import type { ActionState } from "@/lib/types";

const INITIAL_STATE: ActionState = {};

export function ForgotPasswordForm({ disabled = false }: { disabled?: boolean }) {
  const [state, action, pending] = React.useActionState(
    forgotPasswordAction,
    INITIAL_STATE
  );

  return (
    <Card>
      <CardHeader className="space-y-2">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"
          aria-hidden="true"
        >
          <KeyRound className="h-4 w-4" />
        </div>
        <CardTitle className="text-xl">Forgot your password?</CardTitle>
        <CardDescription>
          Enter the email address associated with your Taskora account and
          we&apos;ll send you a password recovery link.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          {state.error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              {state.error}
            </div>
          )}
          {state.success && (
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              {state.success}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="recovery-email">Email address</Label>
            <Input
              id="recovery-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              disabled={disabled || pending}
            />
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={disabled || pending}
          >
            {pending && <Spinner size="sm" />}
            {pending ? "Sending reset link..." : "Send Reset Link"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center border-t border-border pt-5">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}

export function ResetPasswordForm({ disabled = false }: { disabled?: boolean }) {
  const [state, action, pending] = React.useActionState(
    resetPasswordAction,
    INITIAL_STATE
  );

  return (
    <Card>
      <CardHeader className="space-y-2">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"
          aria-hidden="true"
        >
          <Lock className="h-4 w-4" />
        </div>
        <CardTitle className="text-xl">Set a new password</CardTitle>
        <CardDescription>
          Choose a strong new password for your Taskora account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          {state.error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              {state.error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="reset-password">New password</Label>
            <PasswordInput
              id="reset-password"
              name="password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              minLength={6}
              required
              disabled={disabled || pending}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reset-confirm-password">Confirm new password</Label>
            <PasswordInput
              id="reset-confirm-password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              minLength={6}
              required
              disabled={disabled || pending}
            />
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={disabled || pending}
          >
            {pending && <Spinner size="sm" />}
            {pending ? "Updating password..." : "Update Password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
