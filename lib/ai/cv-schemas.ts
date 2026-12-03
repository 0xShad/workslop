import { z } from "zod";
import {
  isSafeResumeUrl,
  normalizeResumeSkills,
  resumeContentSchema,
  RESUME_EXPERIENCE_TYPE_VALUES,
  sanitizeResumeText,
  type ResumeContent,
} from "@/lib/resumes/schema";

export const MAX_CV_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

const cleanStr = (max: number) =>
  z
    .string()
    .catch("")
    .transform((v) => sanitizeResumeText(v).slice(0, max));

export const extractedCvExperienceSchema = z.object({
  type: z
    .enum(RESUME_EXPERIENCE_TYPE_VALUES)
    .catch("project"),
  title: cleanStr(120),
  organization: cleanStr(120),
  location: cleanStr(120).optional().default(""),
  startDate: cleanStr(40).optional().default(""),
  endDate: cleanStr(40).optional().default(""),
  bullets: z
    .array(cleanStr(300))
    .catch([])
    .transform((items) => items.filter((b) => b.length > 0).slice(0, 8)),
  skillsUsed: z
    .array(cleanStr(40))
    .catch([])
    .transform((items) => normalizeResumeSkills(items).slice(0, 12)),
});

export type ExtractedCvExperience = z.output<typeof extractedCvExperienceSchema>;

export const extractedCvLinkSchema = z.object({
  label: cleanStr(40),
  url: z
    .string()
    .catch("")
    .transform((raw) => {
      const trimmed = raw.trim();
      if (!trimmed) return "";
      const withScheme = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      return isSafeResumeUrl(withScheme) ? withScheme.slice(0, 300) : "";
    }),
});

export const extractedCvSchema = z.object({
  fullName: cleanStr(100),
  email: z
    .string()
    .catch("")
    .transform((v) => {
      const trimmed = v.trim().slice(0, 120);
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : "";
    }),
  phone: cleanStr(40),
  location: cleanStr(120),
  bio: cleanStr(600),
  university: cleanStr(160),
  degree: cleanStr(160),
  fieldOfStudy: cleanStr(120).optional().default(""),
  graduationYear: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (typeof val === "number" && Number.isFinite(val)) {
        const yr = Math.round(val);
        return yr >= 1990 && yr <= 2040 ? yr : null;
      }
      if (typeof val === "string") {
        const match = val.match(/\b(199\d|20[0-4]\d)\b/);
        if (match) return Number.parseInt(match[1], 10);
      }
      return null;
    }),
  honors: cleanStr(160).optional().default(""),
  targetRoles: z
    .array(cleanStr(80))
    .catch([])
    .transform((items) => normalizeResumeSkills(items).slice(0, 6)),
  skills: z
    .array(cleanStr(50))
    .catch([])
    .transform((items) => normalizeResumeSkills(items).slice(0, 30)),
  links: z
    .array(extractedCvLinkSchema)
    .catch([])
    .transform((items) => items.filter((item) => item.url.length > 0).slice(0, 6)),
  experiences: z
    .array(extractedCvExperienceSchema)
    .catch([])
    .transform((items) =>
      items.filter((item) => item.title.length > 0).slice(0, 12)
    ),
  suggestedResumeTitle: cleanStr(120),
  suggestedTargetRole: cleanStr(120),
});

export type ExtractedCvData = z.output<typeof extractedCvSchema>;

export const applyExtractedCvRequestSchema = z.object({
  extracted: extractedCvSchema,
  updateProfile: z.boolean().default(true),
  createResume: z.boolean().default(true),
  resumeTitle: cleanStr(120).optional(),
});

export type ApplyExtractedCvInput = z.input<
  typeof applyExtractedCvRequestSchema
>;

export function buildResumeContentFromExtractedCv(
  extracted: ExtractedCvData,
  fallbackEmail: string
): ResumeContent {
  const education =
    extracted.university || extracted.degree
      ? [
          {
            id: "edu-cv-1",
            school: extracted.university,
            degree: extracted.degree,
            field: extracted.fieldOfStudy,
            graduationDate: extracted.graduationYear
              ? String(extracted.graduationYear)
              : "",
            honors: extracted.honors,
          },
        ]
      : [];

  const experience = extracted.experiences.map((exp, idx) => ({
    id: `exp-cv-${idx + 1}`,
    type: exp.type,
    title: exp.title,
    organization: exp.organization,
    location: exp.location,
    startDate: exp.startDate,
    endDate: exp.endDate,
    bullets: exp.bullets,
  }));

  const links = extracted.links.map((link, idx) => ({
    id: `link-cv-${idx + 1}`,
    label: link.label || "Link",
    url: link.url,
  }));

  return resumeContentSchema.parse({
    contact: {
      fullName: extracted.fullName,
      email: extracted.email || fallbackEmail,
      phone: extracted.phone,
      location: extracted.location,
      links,
    },
    summary: extracted.bio,
    education,
    experience,
    skills: extracted.skills,
  });
}
