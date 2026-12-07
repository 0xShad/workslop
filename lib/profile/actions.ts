"use server";

import { revalidatePath, updateTag } from "next/cache";
import { userCacheTag } from "@/lib/cache/tags";
import {
  experienceIdSchema,
  experienceSchema,
  normalizeTagList,
  profileSchema,
  updateSkillLevelSchema,
  type ExperienceInput,
  type ExperienceRecord,
  type ProfileInput,
  type ProfileRecord,
} from "@/lib/profile/schemas";
import { createClient } from "@/lib/supabase/server";

export type ProfileActionResult =
  | { ok: true; profile: ProfileRecord }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type ExperienceActionResult =
  | { ok: true; experience: ExperienceRecord }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type DeleteExperienceResult =
  | { ok: true }
  | { ok: false; error: string };

function extractFieldErrors(
  issues: { path: PropertyKey[]; message: string }[]
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

async function persistProfile(
  input: ProfileInput,
  markOnboardingComplete?: boolean
): Promise<ProfileActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to update your profile." };
  }

  const normalizedInput: ProfileInput = {
    ...input,
    targetRoles: normalizeTagList(input.targetRoles ?? [], 10),
    skills: normalizeTagList(input.skills ?? [], 30),
  };

  const parsed = profileSchema.safeParse(normalizedInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your profile details.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const payload: Record<string, unknown> = {
    id: user.id,
    full_name: parsed.data.fullName,
    career_stage: parsed.data.careerStage,
    university: parsed.data.university,
    degree: parsed.data.degree,
    graduation_year: parsed.data.graduationYear,
    location: parsed.data.location,
    target_roles: parsed.data.targetRoles,
    skills: parsed.data.skills,
    bio: parsed.data.bio,
  };

  if (markOnboardingComplete) {
    payload.onboarding_completed = true;
  }

  const { data, error } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select(
      "id, full_name, career_stage, university, degree, graduation_year, location, target_roles, skills, bio, onboarding_completed, created_at, updated_at"
    )
    .single();

  if (error || !data) {
    return {
      ok: false,
      error:
        "We couldn't save your profile right now. Make sure the Supabase migration has been applied and try again.",
    };
  }

  updateTag(userCacheTag("profile", user.id));
  revalidatePath("/app");
  revalidatePath("/app/profile");
  revalidatePath("/app/onboarding");

  return { ok: true, profile: data as ProfileRecord };
}

export async function updateProfileAction(
  input: ProfileInput
): Promise<ProfileActionResult> {
  return persistProfile(input, true);
}

export async function completeOnboardingAction(
  input: ProfileInput
): Promise<ProfileActionResult> {
  return persistProfile(input, true);
}

export async function addExperienceAction(
  input: ExperienceInput
): Promise<ExperienceActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to add an experience." };
  }

  const cleanedInput: ExperienceInput = {
    ...input,
    bullets: (input.bullets ?? []).map((b) => b.trim()).filter(Boolean),
    skillsUsed: normalizeTagList(input.skillsUsed ?? [], 15),
  };

  const parsed = experienceSchema.safeParse(cleanedInput);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please check the experience details.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const { data, error } = await supabase
    .from("profile_experiences")
    .insert({
      user_id: user.id,
      type: parsed.data.type,
      title: parsed.data.title,
      organization: parsed.data.organization,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate,
      bullets: parsed.data.bullets,
      skills_used: parsed.data.skillsUsed,
    })
    .select(
      "id, user_id, type, title, organization, start_date, end_date, bullets, skills_used, created_at"
    )
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: "We couldn't add that experience right now. Please try again.",
    };
  }

  updateTag(userCacheTag("profile", user.id));
  revalidatePath("/app");
  revalidatePath("/app/profile");

  return { ok: true, experience: data as ExperienceRecord };
}

export async function updateExperienceAction(
  id: string,
  input: ExperienceInput
): Promise<ExperienceActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to update an experience." };
  }

  const parsedId = experienceIdSchema.safeParse({ id });
  if (!parsedId.success) {
    return { ok: false, error: "Invalid experience identifier." };
  }

  const cleanedInput: ExperienceInput = {
    ...input,
    bullets: (input.bullets ?? []).map((b) => b.trim()).filter(Boolean),
    skillsUsed: normalizeTagList(input.skillsUsed ?? [], 15),
  };

  const parsed = experienceSchema.safeParse(cleanedInput);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please check the experience details.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const { data, error } = await supabase
    .from("profile_experiences")
    .update({
      type: parsed.data.type,
      title: parsed.data.title,
      organization: parsed.data.organization,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate,
      bullets: parsed.data.bullets,
      skills_used: parsed.data.skillsUsed,
    })
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id)
    .select(
      "id, user_id, type, title, organization, start_date, end_date, bullets, skills_used, created_at"
    )
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: "We couldn't update that experience right now. Please try again.",
    };
  }

  updateTag(userCacheTag("profile", user.id));
  revalidatePath("/app");
  revalidatePath("/app/profile");

  return { ok: true, experience: data as ExperienceRecord };
}

export async function deleteExperienceAction(
  id: string
): Promise<DeleteExperienceResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to delete an experience." };
  }

  const parsedId = experienceIdSchema.safeParse({ id });
  if (!parsedId.success) {
    return { ok: false, error: "Invalid experience identifier." };
  }

  const { error } = await supabase
    .from("profile_experiences")
    .delete()
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id);

  if (error) {
    return {
      ok: false,
      error: "We couldn't remove that experience right now. Please try again.",
    };
  }

  updateTag(userCacheTag("profile", user.id));
  revalidatePath("/app");
  revalidatePath("/app/profile");

  return { ok: true };
}

export async function updateSkillLevelAction(input: {
  skill: string;
  level: number;
}): Promise<
  | { ok: true; skillLevels: Record<string, number> }
  | { ok: false; error: string }
> {
  const parsed = updateSkillLevelSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid skill level.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to update skills." };
  }

  const { data: existing } = await supabase
    .from("profiles")
    .select("skill_levels")
    .eq("id", user.id)
    .maybeSingle();

  const currentLevels =
    existing &&
    typeof existing.skill_levels === "object" &&
    existing.skill_levels !== null
      ? (existing.skill_levels as Record<string, number>)
      : {};

  const nextLevels: Record<string, number> = {
    ...currentLevels,
    [parsed.data.skill]: parsed.data.level,
  };

  const { error } = await supabase
    .from("profiles")
    .update({ skill_levels: nextLevels })
    .eq("id", user.id);

  if (error) {
    return {
      ok: false,
      error: "We couldn't save your skill level right now. Please try again.",
    };
  }

  updateTag(userCacheTag("profile", user.id));
  revalidatePath("/app/profile");
  return { ok: true, skillLevels: nextLevels };
}
