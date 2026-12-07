"use client";

import * as React from "react";
import { Spinner } from "@/components/loading/spinner";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

interface GoogleAuthButtonProps {
  nextPath?: string;
  disabled?: boolean;
  onError?: (message: string) => void;
}

export function GoogleAuthButton({
  nextPath,
  disabled = false,
  onError,
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = React.useState(false);

  async function handleGoogleLogin() {
    if (loading || disabled) return;
    setLoading(true);
    onError?.("");

    try {
      const supabase = createClient();
      const safeNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "";

      // Store post-auth destination in a short-lived cookie so redirectTo
      // matches Supabase's exact Redirect URL allowlist without query params.
      if (safeNext) {
        document.cookie = `taskora_auth_next=${encodeURIComponent(safeNext)}; Path=/; Max-Age=300; SameSite=Lax`;
      } else {
        document.cookie = "taskora_auth_next=; Path=/; Max-Age=0; SameSite=Lax";
      }

      const redirectTo = `${window.location.origin}/auth/callback`;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        setLoading(false);
        const message = error.message.toLowerCase().includes("provider is not enabled")
          ? "Google sign-in is not enabled in your Supabase project yet. Enable Google under Supabase Authentication → Sign In / Providers."
          : error.message;
        onError?.(message);
        return;
      }

      if (data?.url) {
        window.location.assign(data.url);
      } else {
        setLoading(false);
        onError?.("Could not start Google sign-in. Please try again.");
      }
    } catch (err) {
      setLoading(false);
      onError?.(
        err instanceof Error
          ? err.message
          : "Unable to connect to Google sign-in right now."
      );
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="w-full gap-2.5"
      disabled={disabled || loading}
      onClick={handleGoogleLogin}
    >
      {loading ? (
        <Spinner size="sm" />
      ) : (
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
      )}
      <span>
        {loading ? "Redirecting to Google..." : "Continue with Google"}
      </span>
    </Button>
  );
}
