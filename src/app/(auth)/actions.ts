"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

function getSafeRedirect(rawNext: FormDataEntryValue | null, fallback: string) {
  const value = typeof rawNext === "string" ? rawNext.trim() : "";
  if (value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return fallback;
}

async function getRequestOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "http";
  return host ? `${proto}://${host}` : "http://localhost:3000";
}

function formatAuthError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please check your credentials and try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Your email is not verified yet. Please open the verification link in your inbox or resend it below.";
  }
  if (lower.includes("user already registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (lower.includes("rate limit")) {
    return "Too many attempts right now. Please wait a minute and try again.";
  }
  return rawMessage;
}

export async function loginAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase is not configured yet. Add your URL and anon key to .env.local first.",
    };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Please enter both your email and password." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: formatAuthError(error.message) };
  }

  let defaultView = "/dashboard";
  if (data.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("default_view")
      .eq("id", data.user.id)
      .maybeSingle<{ default_view: string }>();
    if (profile?.default_view) {
      defaultView = profile.default_view;
    }
  }

  const destination = getSafeRedirect(formData.get("next"), defaultView);
  revalidatePath("/", "layout");
  redirect(destination);
}

export async function registerAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase is not configured yet. Add your URL and anon key to .env.local first.",
    };
  }

  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const acceptedTerms = formData.get("acceptTerms") === "on";

  if (!fullName) {
    return { error: "Please enter your full name." };
  }
  if (!email) {
    return { error: "Please enter a valid email address." };
  }
  if (password.length < 6) {
    return { error: "Password must be at least 6 characters long." };
  }
  if (password !== confirmPassword) {
    return { error: "Passwords do not match." };
  }
  if (!acceptedTerms) {
    return {
      error: "Please agree to the Terms and Agreements before creating an account.",
    };
  }

  const origin = await getRequestOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        full_name: fullName,
        terms_accepted: "true",
      },
    },
  });

  if (error) {
    return { error: formatAuthError(error.message) };
  }

  // Supabase returns empty identities when email already exists and confirmation is enabled.
  if (
    data.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    return {
      error:
        "An account with this email already exists. Please sign in or reset your password.",
    };
  }

  if (data.session) {
    const destination = getSafeRedirect(formData.get("next"), "/dashboard");
    revalidatePath("/", "layout");
    redirect(destination);
  }

  return {
    success:
      "Account created! Check your email inbox for the verification link to activate your account.",
  };
}

export async function resendSignupEmailAction(
  rawEmail: string
): Promise<ActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured yet." };
  }

  const email = rawEmail.trim().toLowerCase();
  if (!email) {
    return { error: "Enter your email address first to resend verification." };
  }

  const origin = await getRequestOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return { error: formatAuthError(error.message) };
  }

  return {
    success: `Verification email resent to ${email}. Check your inbox and spam folder.`,
  };
}

export async function forgotPasswordAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured yet." };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) {
    return { error: "Please enter your email address." };
  }

  const origin = await getRequestOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return { error: error.message };
  }

  return {
    success:
      "If an account exists for that email, a password reset link has been sent. Check your inbox (and spam folder).",
  };
}

export async function resetPasswordAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured yet." };
  }

  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password.length < 6) {
    return { error: "New password must be at least 6 characters long." };
  }
  if (password !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function resendVerificationAction(): Promise<ActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured yet." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { error: "No signed-in email address found." };
  }

  const origin = await getRequestOrigin();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: user.email,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  return { success: `Verification email sent to ${user.email}.` };
}

export async function deactivateAccountAction(): Promise<ActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured yet." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      account_status: "deactivated",
      deactivated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  await supabase.from("activity_logs").insert({
    user_id: user.id,
    group_id: null,
    entity_type: "account",
    action: "deactivated",
    summary: "Deactivated account",
  });

  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login?deactivated=1");
}

export async function reactivateAccountAction(): Promise<ActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured yet." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      account_status: "active",
      deactivated_at: null,
    })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  await supabase.from("activity_logs").insert({
    user_id: user.id,
    group_id: null,
    entity_type: "account",
    action: "reactivated",
    summary: "Reactivated account",
  });

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signOutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}
