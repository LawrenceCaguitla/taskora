"use client";

import * as React from "react";
import Link from "next/link";
import { loginAction, registerAction } from "@/app/(auth)/actions";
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
import type { ActionState } from "@/lib/types";

interface AuthFormProps {
  mode: "login" | "register";
  nextPath?: string;
  disabled?: boolean;
}

const INITIAL_STATE: ActionState = {};

export function AuthForm({ mode, nextPath, disabled = false }: AuthFormProps) {
  const action = mode === "login" ? loginAction : registerAction;
  const [state, formAction, pending] = React.useActionState(
    action,
    INITIAL_STATE
  );

  const isLogin = mode === "login";
  const alternateHref = nextPath
    ? `${isLogin ? "/register" : "/login"}?next=${encodeURIComponent(nextPath)}`
    : isLogin
      ? "/register"
      : "/login";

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
      <CardContent>
        <form action={formAction} className="space-y-4">
          {nextPath && <input type="hidden" name="next" value={nextPath} />}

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
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
            >
              {state.success}
            </div>
          )}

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
            <Input
              id="auth-password"
              name="password"
              type="password"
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
            <div className="space-y-2">
              <Label htmlFor="auth-confirm-password">Confirm password</Label>
              <Input
                id="auth-confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter your password"
                minLength={6}
                required
                disabled={disabled || pending}
              />
            </div>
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

          {!isLogin && (
            <p className="text-center text-xs text-muted-foreground">
              By creating an account, you review our{" "}
              <Link
                href="/terms"
                className="font-medium text-primary hover:underline"
              >
                Terms and Agreements
              </Link>
              .
            </p>
          )}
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
