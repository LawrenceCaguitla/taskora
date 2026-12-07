import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export function getInitials(name?: string | null, email?: string | null) {
  const source = (name?.trim() || email?.split("@")[0] || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export async function getAuthContext() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  if (existingProfile) {
    return { supabase, user, profile: existingProfile };
  }

  const fallbackName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" &&
      user.user_metadata.name.trim()) ||
    user.email?.split("@")[0] ||
    "Taskora User";

  const { data: createdProfile } = await supabase
    .from("profiles")
    .upsert({
      id: user.id,
      full_name: fallbackName,
      email: user.email ?? "",
    })
    .select("*")
    .single<Profile>();

  const profile: Profile = createdProfile ?? {
    id: user.id,
    full_name: fallbackName,
    email: user.email ?? "",
    workspace_title: "",
    default_view: "/dashboard",
    created_at: user.created_at,
  };

  return { supabase, user, profile };
}
