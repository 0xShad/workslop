import {
  CAREER_STAGE_OPTIONS,
  type CareerStageValue,
  type ExperienceRecord,
  type ProfileRecord,
} from "@/lib/profile/schemas";

export type ReadinessItemId = "basics" | "education" | "skills" | "experiences";

export interface ReadinessChecklistItem {
  id: ReadinessItemId;
  label: string;
  description: string;
  detail: string;
  completed: boolean;
  href: string;
  ctaLabel: string;
}

export interface ProfileReadinessSummary {
  percentage: number;
  completedCount: number;
  totalCount: number;
  statusLabel: string;
  items: ReadinessChecklistItem[];
}

export interface ApplicationStatsSummary {
  saved: number;
  applied: number;
  interview: number;
  offer: number;
  total: number;
}

export type ReadinessProfileInput = Pick<
  ProfileRecord,
  | "full_name"
  | "career_stage"
  | "university"
  | "degree"
  | "graduation_year"
  | "location"
  | "target_roles"
  | "skills"
  | "bio"
>;

export type ReadinessExperienceInput = Pick<
  ExperienceRecord,
  "id" | "type" | "title"
>;

const MIN_RECOMMENDED_SKILLS = 3;
const MAX_GREETING_NAME_LENGTH = 40;

const CAREER_STAGE_LABEL_MAP: Record<CareerStageValue, string> =
  Object.fromEntries(
    CAREER_STAGE_OPTIONS.map((option) => [option.id, option.label])
  ) as Record<CareerStageValue, string>;

function sanitizeDisplayText(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatGreetingName(input: {
  fullName?: string | null;
  fullNameMeta?: string | null;
  email?: string | null;
}): string {
  const candidates = [
    sanitizeDisplayText(input.fullName),
    sanitizeDisplayText(input.fullNameMeta),
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const firstToken = candidate.split(" ")[0] ?? candidate;
    if (firstToken) {
      return firstToken.slice(0, MAX_GREETING_NAME_LENGTH);
    }
  }

  const cleanEmail = sanitizeDisplayText(input.email);
  if (cleanEmail) {
    const localPart = cleanEmail.split("@")[0]?.trim() ?? "";
    if (localPart) {
      return localPart.slice(0, MAX_GREETING_NAME_LENGTH);
    }
  }

  return "there";
}

export function getUserInitials(
  name?: string | null,
  email?: string | null
): string {
  const cleanName = sanitizeDisplayText(name);
  if (cleanName) {
    const parts = cleanName.split(" ").filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
    }
    return cleanName.slice(0, 2).toUpperCase();
  }

  const cleanEmail = sanitizeDisplayText(email);
  if (cleanEmail) {
    const local = cleanEmail.split("@")[0]?.trim() ?? "";
    if (local) {
      return local.slice(0, 2).toUpperCase();
    }
  }

  return "WS";
}

export function formatCareerStageLabel(
  stage: CareerStageValue | null | undefined
): string {
  if (!stage) return "Student & Early-Career";
  return CAREER_STAGE_LABEL_MAP[stage] ?? "Student & Early-Career";
}

export function calculateProfileReadiness(
  profile: ReadinessProfileInput,
  experiences: ReadonlyArray<ReadinessExperienceInput>
): ProfileReadinessSummary {
  const fullName = sanitizeDisplayText(profile.full_name);
  const location = sanitizeDisplayText(profile.location);
  const university = sanitizeDisplayText(profile.university);
  const degree = sanitizeDisplayText(profile.degree);
  const targetRolesCount = (profile.target_roles ?? []).filter(
    (role) => sanitizeDisplayText(role).length > 0
  ).length;
  const skillsCount = (profile.skills ?? []).filter(
    (skill) => sanitizeDisplayText(skill).length > 0
  ).length;
  const experiencesCount = experiences.length;

  const basicsCompleted =
    fullName.length > 0 &&
    profile.career_stage !== null &&
    (location.length > 0 || targetRolesCount > 0);

  const educationCompleted = university.length > 0 && degree.length > 0;
  const skillsCompleted = skillsCount >= MIN_RECOMMENDED_SKILLS;
  const experiencesCompleted = experiencesCount >= 1;

  const items: ReadinessChecklistItem[] = [
    {
      id: "basics",
      label: "Basics & target roles",
      description: "Name, career stage, location, or target roles.",
      detail: basicsCompleted
        ? targetRolesCount > 0
          ? `${targetRolesCount} target ${targetRolesCount === 1 ? "role" : "roles"} set`
          : location
        : "Add your stage & target roles",
      completed: basicsCompleted,
      href: "/app/profile#basics",
      ctaLabel: basicsCompleted ? "Edit" : "Complete",
    },
    {
      id: "education",
      label: "Education",
      description: "University, degree program, and expected graduation.",
      detail: educationCompleted
        ? profile.graduation_year
          ? `${degree} · Class of ${profile.graduation_year}`
          : `${degree} · ${university}`
        : "Add school & degree",
      completed: educationCompleted,
      href: "/app/profile#education",
      ctaLabel: educationCompleted ? "Edit" : "Add",
    },
    {
      id: "skills",
      label: "Core skills",
      description: `List at least ${MIN_RECOMMENDED_SKILLS} real skills for accurate job matching.`,
      detail:
        skillsCount > 0
          ? `${skillsCount} ${skillsCount === 1 ? "skill" : "skills"} listed`
          : `Add ${MIN_RECOMMENDED_SKILLS}+ skills`,
      completed: skillsCompleted,
      href: "/app/profile#skills",
      ctaLabel: skillsCompleted ? "Edit" : "Add skills",
    },
    {
      id: "experiences",
      label: "Projects & experiences",
      description: "Internships, capstone projects, or student org leadership.",
      detail:
        experiencesCount > 0
          ? `${experiencesCount} ${experiencesCount === 1 ? "entry" : "entries"} added`
          : "Add at least 1 project or internship",
      completed: experiencesCompleted,
      href: "/app/profile#experiences",
      ctaLabel: experiencesCompleted ? "Manage" : "Add entry",
    },
  ];

  const completedCount = items.filter((item) => item.completed).length;
  const totalCount = items.length;
  const percentage = Math.round((completedCount / totalCount) * 100);

  let statusLabel = "Just getting started";
  if (percentage === 100) {
    statusLabel = "Profile ready";
  } else if (percentage >= 75) {
    statusLabel = "Almost ready";
  } else if (percentage >= 25) {
    statusLabel = "Building momentum";
  }

  return {
    percentage,
    completedCount,
    totalCount,
    statusLabel,
    items,
  };
}

function clampNonNegativeInt(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.floor(value);
}

export function summarizeApplicationStats(
  counts?: Partial<Omit<ApplicationStatsSummary, "total">>
): ApplicationStatsSummary {
  const saved = clampNonNegativeInt(counts?.saved);
  const applied = clampNonNegativeInt(counts?.applied);
  const interview = clampNonNegativeInt(counts?.interview);
  const offer = clampNonNegativeInt(counts?.offer);

  return {
    saved,
    applied,
    interview,
    offer,
    total: saved + applied + interview + offer,
  };
}

export function createEmptyApplicationStats(): ApplicationStatsSummary {
  return summarizeApplicationStats();
}
