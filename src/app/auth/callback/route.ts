import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

function getSafeNext(raw: string | null | undefined) {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return "/dashboard";
}

function getRedirectOrigin(request: Request, url: URL) {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocal = process.env.NODE_ENV === "development";
  if (!isLocal && forwardedHost) {
    return `https://${forwardedHost}`;
  }
  return url.origin;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = getRedirectOrigin(request, url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const oauthError = url.searchParams.get("error");
  const oauthErrorDesc = url.searchParams.get("error_description");

  const cookieStore = await cookies();
  const cookieNext = cookieStore.get("taskora_auth_next")?.value
    ? decodeURIComponent(cookieStore.get("taskora_auth_next")!.value)
    : null;
  const nextParam = url.searchParams.get("next") || cookieNext;
  const safeNext = getSafeNext(nextParam);

  function redirectWithCleanup(target: URL) {
    const res = NextResponse.redirect(target);
    if (cookieNext) {
      res.cookies.set("taskora_auth_next", "", { path: "/", maxAge: 0 });
    }
    return res;
  }

  if (oauthError) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set(
      "error",
      oauthError === "access_denied" ? "oauth_cancelled" : "oauth_failed"
    );
    if (oauthErrorDesc) {
      loginUrl.searchParams.set("message", oauthErrorDesc.slice(0, 180));
    }
    return redirectWithCleanup(loginUrl);
  }

  if (!isSupabaseConfigured()) {
    return redirectWithCleanup(new URL("/login", origin));
  }

  const supabase = await createClient();

  // 1. PKCE OAuth or Email Verification / Recovery code exchange
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      let destination = safeNext;
      if (!nextParam && data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("default_view")
          .eq("id", data.user.id)
          .maybeSingle<{ default_view: string }>();
        if (profile?.default_view) {
          destination = getSafeNext(profile.default_view);
        }
      }
      return redirectWithCleanup(new URL(destination, origin));
    }

    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("error", "oauth_failed");
    loginUrl.searchParams.set("message", error.message.slice(0, 180));
    return redirectWithCleanup(loginUrl);
  }

  // 2. Email OTP token_hash verification (email confirmation / recovery)
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      return redirectWithCleanup(new URL(safeNext, origin));
    }
  }

  return redirectWithCleanup(new URL("/login?error=link_expired", origin));
}
