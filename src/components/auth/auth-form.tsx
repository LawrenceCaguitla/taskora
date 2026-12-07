"use client";

import * as React from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import {
  loginAction,
  registerAction,
  resendSignupEmailAction,
} from "@/app/(auth)/actions";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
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
import { Separator } from "@/components/ui/separator";
import type { ActionState } from "@/lib/types";

interface AuthFormProps {
  mode: "login" | "register";
  nextPath?: string;
  notice?: string;
  errorNotice?: string;
  disabled?: boolean;
}

const INITIAL_STATE: ActionState = {};

export function AuthForm({
  mode,
  nextPath,
  notice,
  errorNotice,
  disabled = false,
}: AuthFormProps) {
  const action = mode === "login" ? loginAction : registerAction;
  const [state, formAction, pending] = React.useActionState(
    action,
    INITIAL_STATE
  );
  const [oauthError, setOauthError] = React.useState<string>("");
  const [emailValue, setEmailValue] = React.useState<string>("");
  const [resendState, setResendState] = React.useState<ActionState>({});
  const [resending, startResend] = React.useTransition();

  const isLogin = mode === "login";
  const alternateHref = nextPath
    ? `${isLogin ? "/register" : "/login"}?next=${encodeURIComponent(nextPath)}`
    : isLogin
      ? "/register"
      : "/login";

  const activeError = state.error || oauthError || errorNotice;
  const activeSuccess = state.success || resendState.success;
  const showResendVerification =
    Boolean(
      (state.error && state.error.toLowerCase().includes("not verified")) ||
        (state.success &&
          state.success.toLowerCase().includes("verification link"))
    ) && emailValue.trim().length > 0;

  function handleResend() {
    setResendState({});
    startResend(async () => {
      const res = await resendSignupEmailAction(emailValue);
      setResendState(res);
    });
  }

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-xl">
          {isLogin ? "Welcome back" : "Create an account"}
        </CardTitle>
        <CardDescription>
          {isLogin
            ? "Sign in to access your Taskora personal tasks and shared groups."
            : "Get started with Taskora to organize personal and group to-dos."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {notice && !activeError && (
          <div
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
          >
            {notice}
          </div>
        )}

        {activeError && (
          <div
            role="alert"
            className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            <p>{activeError}</p>
            {showResendVerification && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={resending}
                onClick={handleResend}
                className="border-destructive/30 bg-card text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                {resending ? (
                  <Spinner size="xs" />
                ) : (
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {resending ? "Sending..." : "Resend verification email"}
              </Button>
            )}
          </div>
        )}

        {resendState.error && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {resendState.error}
          </div>
        )}

        {activeSuccess && (
          <div
            role="status"
            className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
          >
            <p>{activeSuccess}</p>
            {showResendVerification && !resendState.success && (
              <button
                type="button"
                disabled={resending}
                onClick={handleResend}
                className="inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-2 hover:opacity-80 disabled:opacity-50"
              >
                {resending ? "Resending..." : "Didn't receive it? Resend email"}
              </button>
            )}
          </div>
        )}

        {/* Google OAuth */}
        <GoogleAuthButton
          nextPath={nextPath}
          disabled={disabled || pending}
          onError={(msg) => setOauthError(msg)}
        />

        <div className="relative flex items-center py-1">
          <Separator className="flex-1" />
          <span className="px-3 text-xs uppercase tracking-wider text-muted-foreground">
            or continue with email
          </span>
          <Separator className="flex-1" />
        </div>

        {/* Email + Password Form */}
        <form action={formAction} className="space-y-4">
          {nextPath && <input type="hidden" name="next" value={nextPath} />}

          {!isLogin && (
            <div className="space-y-2">
              <Label htmlFor="full-name">Full name</Label>
              <Input
                id="full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="Alex Lee"
                required
                disabled={disabled || pending}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="auth-email">Email</Label>
            <Input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={emailValue}
              onChange={(e) => setEmailValue(e.target.value)}
              required
              disabled={disabled || pending}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="auth-password">Password</Label>
              {isLogin && (
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <PasswordInput
              id="auth-password"
              name="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              placeholder={
                isLogin ? "Enter your password" : "At least 6 characters"
              }
              minLength={6}
              required
              disabled={disabled || pending}
            />
          </div>

          {!isLogin && (
            <>
              <div className="space-y-2">
                <Label htmlFor="auth-confirm-password">Confirm password</Label>
                <PasswordInput
                  id="auth-confirm-password"
                  name="confirmPassword"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  minLength={6}
                  required
                  disabled={disabled || pending}
                />
              </div>

              <label
                htmlFor="accept-terms"
                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground"
              >
                <input
                  id="accept-terms"
                  name="acceptTerms"
                  type="checkbox"
                  required
                  disabled={disabled || pending}
                  className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                />
                <span>
                  I have read and agree to the Taskora{" "}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="font-medium text-primary hover:underline"
                  >
                    Terms and Agreements
                  </Link>
                  .
                </span>
              </label>
            </>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={disabled || pending}
          >
            {pending && <Spinner size="sm" />}
            {pending
              ? isLogin
                ? "Signing in..."
                : "Creating account..."
              : isLogin
                ? "Sign in"
                : "Create account"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center border-t border-border pt-5">
        <p className="text-sm text-muted-foreground">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <Link
            href={alternateHref}
            className="font-medium text-primary hover:underline"
          >
            {isLogin ? "Create one" : "Sign in"}
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
