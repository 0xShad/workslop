import { cacheLife, cacheTag } from "next/cache";
import { PRIVATE_CACHE_LIFE, userCacheTag } from "@/lib/cache/tags";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";
import {
  formatCareerStageLabel,
  formatGreetingName,
  getUserInitials,
} from "@/lib/dashboard/readiness";

export interface ShellUserInfo {
  displayName: string;
  firstName: string;
  initials: string;
  avatarUrl: string | null;
  planSubtitle: string;
  email: string | null;
  applicationsCount: number;
}

export async function getShellUserInfo(): Promise<ShellUserInfo | null> {
  "use cache: private";
  cacheLife(PRIVATE_CACHE_LIFE);

  const data = await getAuthenticatedProfileData();
  if (!data) return null;

  const { user, profile } = data;
  cacheTag(
    userCacheTag("profile", user.id),
    userCacheTag("applications", user.id)
  );

  const supabase = await createClient();
  const { count } = await supabase
    .from("applications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const displayName =
    profile.full_name.trim() ||
    user.fullNameMeta.trim() ||
    user.email?.split("@")[0] ||
    "Student";
  const firstName = formatGreetingName({
    fullName: profile.full_name,
    fullNameMeta: user.fullNameMeta,
    email: user.email,
  });
  const initials = getUserInitials(displayName, user.email);
  const stage = formatCareerStageLabel(profile.career_stage) ?? "Student";

  return {
    displayName,
    firstName,
    initials,
    avatarUrl: profile.avatar_url?.trim() || null,
    planSubtitle: `${stage} · Free plan`,
    email: user.email ?? null,
    applicationsCount: count ?? 0,
  };
}
