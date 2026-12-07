import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

export const metadata: Metadata = {
  title: "Forgot Password",
};

export default function ForgotPasswordPage() {
  return (
    <Card>
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <KeyRound className="h-4 w-4" />
          </div>
          <Badge variant="outline">Starter Layout</Badge>
        </div>
        <CardTitle className="text-xl">Forgot your password?</CardTitle>
        <CardDescription>
          Enter the email address associated with your Taskora account and
          we&apos;ll send password recovery instructions once recovery is
          enabled.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* ponytail: starter UI only; wire Supabase resetPasswordForEmail in future Account Management phase */}
        <div className="space-y-2">
          <Label htmlFor="recovery-email">Email address</Label>
          <Input
            id="recovery-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            disabled
          />
        </div>
        <Button type="button" className="w-full" disabled>
          Send Reset Link
        </Button>
        <p className="rounded-lg border border-dashed border-border bg-muted/40 px-3.5 py-2.5 text-center text-xs text-muted-foreground">
          Password recovery is prepared as a starter layout and will be
          connected in a future update.
        </p>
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
