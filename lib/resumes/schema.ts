import { z } from "zod";
import type {
  ExperienceRecord,
  ExperienceTypeValue,
  ProfileRecord,
} from "@/lib/profile/schemas";

export const RESUME_TEMPLATE_VALUES = [
  "clean-ats",
  "modern-minimal",
] as const;

export type ResumeTemplateKey = (typeof RESUME_TEMPLATE_VALUES)[number];

export const RESUME_TEMPLATE_OPTIONS: ReadonlyArray<{
  id: ResumeTemplateKey;
  label: string;
  description: string;
}> = [
  {
    id: "clean-ats",
    label: "Clean ATS",
    description:
      "Classic single-column layout optimized for ATS parsers and recruiters.",
  },
  {
    id: "modern-minimal",
    label: "Modern Minimal",
    description:
      "Refined editorial header with subtle cobalt accents and airy hierarchy.",
  },
];

export const RESUME_EXPERIENCE_TYPE_VALUES = [
  "internship",
  "project",
  "work",
  "org",
] as const;

export type ResumeExperienceType = (typeof RESUME_EXPERIENCE_TYPE_VALUES)[number];

export const RESUME_EXPERIENCE_TYPE_LABELS: Record<ResumeExperienceType, string> = {
  internship: "Internship",
  project: "Project",
  work: "Work",
  org: "Student Org",
};

export function isSafeResumeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function formatDisplayUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";

  return trimmed
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "");
}

export function sanitizeResumeText(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export function normalizeResumeSkills(skills: readonly string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const raw of skills) {
    const cleaned = sanitizeResumeText(raw);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(cleaned);
    if (normalized.length >= 40) break;
  }

  return normalized;
}

export function moveItem<T>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (moved !== undefined) {
    next.splice(toIndex, 0, moved);
  }
  return next;
}

const safeText = (max: number, label: string) =>
  z
    .string()
    .transform(sanitizeResumeText)
    .refine((val) => val.length <= max, {
      message: `${label} must be ${max} characters or fewer.`,
    });

export const resumeLinkSchema = z.object({
  id: z.string().trim().min(1).max(64),
  label: safeText(40, "Link label").default(""),
  url: z
    .string()
    .trim()
    .max(300, "Link URL must be 300 characters or fewer.")
    .refine(isSafeResumeUrl, {
      message: "Links must start with http:// or https://.",
    })
    .default(""),
});

export type ResumeLink = z.output<typeof resumeLinkSchema>;

export const resumeContactSchema = z.object({
  fullName: safeText(100, "Full name").default(""),
  email: z
    .string()
    .trim()
    .max(120, "Email must be 120 characters or fewer.")
    .refine((val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: "Please enter a valid email address.",
    })
    .default(""),
  phone: safeText(40, "Phone number").default(""),
  location: safeText(120, "Location").default(""),
  links: z
    .array(resumeLinkSchema)
    .max(6, "You can add up to 6 links.")
    .default([]),
});

export type ResumeContact = z.output<typeof resumeContactSchema>;

export const resumeEducationItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  school: safeText(160, "School").default(""),
  degree: safeText(160, "Degree").default(""),
  field: safeText(120, "Field of study").default(""),
  graduationDate: safeText(40, "Graduation date").default(""),
  honors: safeText(160, "Honors or GPA").default(""),
});

export type ResumeEducationItem = z.output<typeof resumeEducationItemSchema>;

export const resumeExperienceItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  type: z.enum(RESUME_EXPERIENCE_TYPE_VALUES).default("project"),
  title: safeText(120, "Role or project title").default(""),
  organization: safeText(120, "Organization").default(""),
  location: safeText(120, "Location").default(""),
  startDate: safeText(40, "Start date").default(""),
  endDate: safeText(40, "End date").default(""),
  bullets: z
    .array(safeText(320, "Bullet point"))
    .max(10, "You can add up to 10 bullet points per item.")
    .default([]),
});

export type ResumeExperienceItem = z.output<typeof resumeExperienceItemSchema>;

export const resumeContentSchema = z.object({
  contact: resumeContactSchema.default({
    fullName: "",
    email: "",
    phone: "",
    location: "",
    links: [],
  }),
  summary: safeText(800, "Summary").default(""),
  education: z
    .array(resumeEducationItemSchema)
    .max(6, "You can add up to 6 education entries.")
    .default([]),
  experience: z
    .array(resumeExperienceItemSchema)
    .max(16, "You can add up to 16 experience entries.")
    .default([]),
  skills: z
    .array(
      z
        .string()
        .transform(sanitizeResumeText)
        .refine((val) => val.length > 0, {
          message: "Skill cannot be empty.",
        })
        .refine((val) => val.length <= 60, {
          message: "Each skill must be 60 characters or fewer.",
        })
    )
    .max(40, "You can add up to 40 skills.")
    .transform((items) => normalizeResumeSkills(items))
    .default([]),
});

export type ResumeContentInput = z.input<typeof resumeContentSchema>;
export type ResumeContent = z.output<typeof resumeContentSchema>;

export const resumeIdSchema = z.object({
  id: z.string().uuid("Invalid resume identifier."),
});

export const createResumeSchema = z.object({
  title: z
    .string()
    .transform(sanitizeResumeText)
    .refine((val) => val.length >= 1, {
      message: "Please enter a resume title.",
    })
    .refine((val) => val.length <= 120, {
      message: "Resume title must be 120 characters or fewer.",
    }),
  targetRole: safeText(120, "Target role").default(""),
  templateKey: z.enum(RESUME_TEMPLATE_VALUES).default("clean-ats"),
});

export type CreateResumeInput = z.input<typeof createResumeSchema>;

export const updateResumeSchema = z.object({
  title: z
    .string()
    .transform(sanitizeResumeText)
    .refine((val) => val.length >= 1, {
      message: "Please enter a resume title.",
    })
    .refine((val) => val.length <= 120, {
      message: "Resume title must be 120 characters or fewer.",
    }),
  targetRole: safeText(120, "Target role").default(""),
  templateKey: z.enum(RESUME_TEMPLATE_VALUES).default("clean-ats"),
  content: resumeContentSchema,
});

export type UpdateResumeInput = z.input<typeof updateResumeSchema>;

export interface ResumeRecord {
  id: string;
  user_id: string;
  title: string;
  target_role: string;
  template_key: ResumeTemplateKey;
  content: ResumeContent;
  pdf_storage_path: string | null;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export function createEmptyResumeContent(): ResumeContent {
  return {
    contact: {
      fullName: "",
      email: "",
      phone: "",
      location: "",
      links: [],
    },
    summary: "",
    education: [],
    experience: [],
    skills: [],
  };
}

export function parseResumeContent(raw: unknown): ResumeContent {
  const parsed = resumeContentSchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data;
  }
  return createEmptyResumeContent();
}

function mapExperienceType(type: ExperienceTypeValue): ResumeExperienceType {
  if (
    type === "internship" ||
    type === "project" ||
    type === "work" ||
    type === "org"
  ) {
    return type;
  }
  return "project";
}

/**
 * Seeds structured resume content strictly from the user's real profile data.
 * Never invents placeholder work experience, schools, or skills.
 */
export function buildResumeContentFromProfile(
  profile: ProfileRecord | null,
  email: string | undefined | null,
  experiences: readonly ExperienceRecord[]
): ResumeContent {
  const fullName = sanitizeResumeText(profile?.full_name ?? "");
  const cleanEmail = (email ?? "").trim();
  const location = sanitizeResumeText(profile?.location ?? "");
  const summary = sanitizeResumeText(profile?.bio ?? "");

  const school = sanitizeResumeText(profile?.university ?? "");
  const degree = sanitizeResumeText(profile?.degree ?? "");
  const graduationDate =
    profile?.graduation_year != null ? String(profile.graduation_year) : "";

  const education: ResumeEducationItem[] =
    school || degree || graduationDate
      ? [
          {
            id: "edu-profile-1",
            school,
            degree,
            field: "",
            graduationDate,
            honors: "",
          },
        ]
      : [];

  const mappedExperiences: ResumeExperienceItem[] = experiences
    .slice(0, 16)
    .map((exp, index) => ({
      id: exp.id || `exp-profile-${index + 1}`,
      type: mapExperienceType(exp.type),
      title: sanitizeResumeText(exp.title ?? ""),
      organization: sanitizeResumeText(exp.organization ?? ""),
      location: "",
      startDate: sanitizeResumeText(exp.start_date ?? ""),
      endDate: sanitizeResumeText(exp.end_date ?? ""),
      bullets: (exp.bullets ?? [])
        .map((bullet) => sanitizeResumeText(bullet))
        .filter((bullet) => bullet.length > 0)
        .slice(0, 10),
    }));

  const skills = normalizeResumeSkills(profile?.skills ?? []);

  return resumeContentSchema.parse({
    contact: {
      fullName,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ? cleanEmail : "",
      phone: "",
      location,
      links: [],
    },
    summary,
    education,
    experience: mappedExperiences,
    skills,
  });
}
