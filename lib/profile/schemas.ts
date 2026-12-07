import { z } from "zod";

export const CAREER_STAGE_OPTIONS = [
  { id: "student_intern", label: "Student / Intern" },
  { id: "fresh_grad", label: "Fresh Graduate" },
  { id: "early_career", label: "Early-Career" },
] as const;

export const CAREER_STAGE_VALUES = [
  "student_intern",
  "fresh_grad",
  "early_career",
] as const;

export type CareerStageValue = (typeof CAREER_STAGE_VALUES)[number];

export const EXPERIENCE_TYPE_OPTIONS = [
  { id: "internship", label: "Internship" },
  { id: "project", label: "Project" },
  { id: "org", label: "Student Org" },
  { id: "work", label: "Work" },
] as const;

export const EXPERIENCE_TYPE_VALUES = [
  "project",
  "internship",
  "work",
  "org",
] as const;

export type ExperienceTypeValue = (typeof EXPERIENCE_TYPE_VALUES)[number];

export function normalizeTagList(items: string[], maxItems: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of items) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= maxItems) break;
  }

  return result;
}

export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Please enter your full name.")
    .max(100, "Full name must be 100 characters or fewer."),
  careerStage: z.enum(CAREER_STAGE_VALUES, {
    error: "Please select your current career stage.",
  }),
  university: z
    .string()
    .trim()
    .max(160, "University must be 160 characters or fewer.")
    .default(""),
  degree: z
    .string()
    .trim()
    .max(160, "Degree or program must be 160 characters or fewer.")
    .default(""),
  graduationYear: z
    .union([
      z.number().int().min(1990, "Enter a valid graduation year.").max(2040, "Enter a valid graduation year."),
      z.null(),
    ])
    .default(null),
  location: z
    .string()
    .trim()
    .max(120, "Location must be 120 characters or fewer.")
    .default(""),
  targetRoles: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Role cannot be empty.")
        .max(80, "Each target role must be 80 characters or fewer.")
    )
    .max(10, "You can add up to 10 target roles.")
    .default([]),
  skills: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Skill cannot be empty.")
        .max(60, "Each skill must be 60 characters or fewer.")
    )
    .max(30, "You can add up to 30 skills.")
    .default([]),
  bio: z
    .string()
    .trim()
    .max(600, "Bio must be 600 characters or fewer.")
    .default(""),
});

export type ProfileInput = z.input<typeof profileSchema>;
export type ProfileData = z.output<typeof profileSchema>;

export const experienceSchema = z.object({
  type: z.enum(EXPERIENCE_TYPE_VALUES, {
    error: "Please select an experience type.",
  }),
  title: z
    .string()
    .trim()
    .min(1, "Please enter a title or role.")
    .max(120, "Title must be 120 characters or fewer."),
  organization: z
    .string()
    .trim()
    .max(120, "Organization must be 120 characters or fewer.")
    .default(""),
  startDate: z
    .string()
    .trim()
    .max(40, "Start date must be 40 characters or fewer.")
    .default(""),
  endDate: z
    .string()
    .trim()
    .max(40, "End date must be 40 characters or fewer.")
    .default(""),
  bullets: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Bullet point cannot be empty.")
        .max(300, "Each bullet point must be 300 characters or fewer.")
    )
    .max(8, "You can add up to 8 bullet points per experience.")
    .default([]),
  skillsUsed: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Skill cannot be empty.")
        .max(60, "Each skill must be 60 characters or fewer.")
    )
    .max(15, "You can tag up to 15 skills per experience.")
    .default([]),
});

export type ExperienceInput = z.input<typeof experienceSchema>;
export type ExperienceData = z.output<typeof experienceSchema>;

export const experienceIdSchema = z.object({
  id: z.string().uuid("Invalid experience identifier."),
});

export const updateSkillLevelSchema = z.object({
  skill: z
    .string()
    .trim()
    .min(1, "Skill name is required.")
    .max(60, "Skill name must be 60 characters or fewer."),
  level: z
    .number()
    .int()
    .min(10, "Level must be at least 10%.")
    .max(100, "Level cannot exceed 100%."),
});

export const AVATAR_BUCKET = "avatars";
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AvatarMimeType = (typeof AVATAR_ALLOWED_MIME_TYPES)[number];

const AVATAR_MIME_TO_EXT: Record<AvatarMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function validateAvatarMeta(file: {
  type: string;
  size: number;
}): { ok: true; ext: string; mimeType: AvatarMimeType } | { ok: false; error: string } {
  const mime = file.type.toLowerCase().trim() as AvatarMimeType;
  if (!AVATAR_ALLOWED_MIME_TYPES.includes(mime)) {
    return {
      ok: false,
      error: "Please upload a JPG, PNG, or WebP image.",
    };
  }
  if (file.size <= 0) {
    return {
      ok: false,
      error: "The selected image file is empty.",
    };
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return {
      ok: false,
      error: "Profile picture must be 2 MB or smaller.",
    };
  }
  return {
    ok: true,
    ext: AVATAR_MIME_TO_EXT[mime],
    mimeType: mime,
  };
}

/**
 * Extracts the storage object path (`{userId}/filename`) from a Supabase public avatars URL.
 * Returns null for external URLs (e.g. Google OAuth photos) or paths outside the user's own folder.
 */
export function extractOwnedAvatarStoragePath(
  avatarUrl: string | null | undefined,
  userId: string
): string | null {
  if (!avatarUrl || !userId) return null;
  const marker = `/storage/v1/object/public/${AVATAR_BUCKET}/`;
  const idx = avatarUrl.indexOf(marker);
  if (idx === -1) return null;

  const rawPath = avatarUrl.slice(idx + marker.length).split("?")[0] ?? "";
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    return null;
  }

  if (!decodedPath.startsWith(`${userId}/`) || decodedPath.includes("..")) {
    return null;
  }

  return decodedPath;
}

export interface ProfileRecord {
  id: string;
  full_name: string;
  avatar_url?: string;
  career_stage: CareerStageValue | null;
  university: string;
  degree: string;
  graduation_year: number | null;
  location: string;
  target_roles: string[];
  skills: string[];
  skill_levels?: Record<string, number>;
  bio: string;
  onboarding_completed: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ExperienceRecord {
  id: string;
  user_id: string;
  type: ExperienceTypeValue;
  title: string;
  organization: string;
  start_date: string;
  end_date: string;
  bullets: string[];
  skills_used: string[];
  created_at: string;
}
