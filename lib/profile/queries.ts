import { cacheLife, cacheTag } from "next/cache";
import { PRIVATE_CACHE_LIFE, userCacheTag } from "@/lib/cache/tags";
import { getAuthenticatedUserFromClaims } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { ExperienceRecord, ProfileRecord } from "@/lib/profile/schemas";

export async function getAuthenticatedProfileData(): Promise<{
  user: { id: string; email: string | undefined; fullNameMeta: string };
  profile: ProfileRecord;
  experiences: ExperienceRecord[];
} | null> {
  "use cache: private";
  cacheLife(PRIVATE_CACHE_LIFE);

  const supabase = await createClient();
  const user = await getAuthenticatedUserFromClaims(supabase);

  if (!user) return null;

  cacheTag(userCacheTag("profile", user.id));

  const { fullNameMeta, avatarUrlMeta } = user;

  const [{ data: existingProfile }, { data: experiencesData }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select(
          "id, full_name, avatar_url, career_stage, university, degree, graduation_year, location, target_roles, skills, skill_levels, bio, onboarding_completed, created_at, updated_at"
        )
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("profile_experiences")
        .select(
          "id, user_id, type, title, organization, start_date, end_date, bullets, skills_used, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  let profile: ProfileRecord;

  if (existingProfile) {
    profile = existingProfile as ProfileRecord;
  } else {
    const fallbackProfile: ProfileRecord = {
      id: user.id,
      full_name: fullNameMeta,
      avatar_url: avatarUrlMeta,
      career_stage: null,
      university: "",
      degree: "",
      graduation_year: null,
      location: "",
      target_roles: [],
      skills: [],
      skill_levels: {},
      bio: "",
      onboarding_completed: false,
    };

    const { data: inserted } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          full_name: fullNameMeta,
          avatar_url: avatarUrlMeta,
        },
        { onConflict: "id" }
      )
      .select(
        "id, full_name, avatar_url, career_stage, university, degree, graduation_year, location, target_roles, skills, skill_levels, bio, onboarding_completed, created_at, updated_at"
      )
      .maybeSingle();

    profile = (inserted as ProfileRecord | null) ?? fallbackProfile;
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      fullNameMeta,
    },
    profile,
    experiences: (experiencesData as ExperienceRecord[] | null) ?? [],
  };
}

export interface ProfileActivityMetrics {
  totalApplications: number;
  interviewCount: number;
  activityTimestamps: string[];
}

export async function getProfileActivityMetrics(
  userId: string
): Promise<ProfileActivityMetrics> {
  "use cache: private";
  cacheLife(PRIVATE_CACHE_LIFE);
  cacheTag(userCacheTag("applications", userId));

  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("status, applied_at, created_at")
    .eq("user_id", userId);

  const rows = (data ?? []) as Array<{
    status: string;
    applied_at: string | null;
    created_at: string;
  }>;

  const interviewCount = rows.filter((r) => r.status === "interview").length;
  const activityTimestamps = rows.map((r) => r.applied_at ?? r.created_at);

  return {
    totalApplications: rows.length,
    interviewCount,
    activityTimestamps,
  };
}
