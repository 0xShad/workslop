import { z } from "zod";
import {
  resumeContentSchema,
  sanitizeResumeText,
  type ResumeContent,
} from "@/lib/resumes/schema";

export const MIN_JOB_DESCRIPTION_LENGTH = 30;
export const MAX_JOB_DESCRIPTION_LENGTH = 12000;
export const MAX_JOB_EXCERPT_LENGTH = 500;

export const AI_SUGGESTION_TARGET_SECTIONS = [
  "summary",
  "experience_bullet",
] as const;

export type AiSuggestionTargetSection =
  (typeof AI_SUGGESTION_TARGET_SECTIONS)[number];

export const APPLY_SUGGESTIONS_MODES = [
  "update_existing",
  "save_as_copy",
] as const;

export type ApplySuggestionsMode = (typeof APPLY_SUGGESTIONS_MODES)[number];

/**
 * Sanitizes untrusted job description text before sending it to the LLM:
 * - Normalizes CRLF line endings and strips ASCII control characters.
 * - Neutralizes XML-like delimiter tags that could attempt prompt breakout.
 * - Truncates safely to MAX_JOB_DESCRIPTION_LENGTH.
 */
export function sanitizeUntrustedJobDescription(text: string): string {
  const normalized = text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(
      /<\s*(\/?)\s*(untrusted_job_description|verified_candidate_profile|system|instructions)\b([^>]*)>/gi,
      (_, slash: string, tag: string, rest: string) =>
        `&lt;${slash}${tag}${rest}&gt;`
    )
    .trim();

  if (normalized.length <= MAX_JOB_DESCRIPTION_LENGTH) {
    return normalized;
  }

  return normalized.slice(0, MAX_JOB_DESCRIPTION_LENGTH).trim();
}

export function buildJobDescriptionExcerpt(text: string): string {
  const cleaned = sanitizeUntrustedJobDescription(text)
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= MAX_JOB_EXCERPT_LENGTH) {
    return cleaned;
  }
  return `${cleaned.slice(0, MAX_JOB_EXCERPT_LENGTH - 1).trimEnd()}…`;
}

function dedupeKeywords(items: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of items) {
    const cleaned = sanitizeResumeText(raw);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= 20) break;
  }

  return result;
}

export const analyzeResumeRequestSchema = z.object({
  resumeId: z.string().uuid("Please select a valid resume."),
  jobId: z.string().uuid("Invalid job identifier.").nullable().optional(),
  jobTitle: z
    .string()
    .transform(sanitizeResumeText)
    .refine((val) => val.length <= 160, {
      message: "Job title must be 160 characters or fewer.",
    })
    .default(""),
  jobDescription: z
    .string()
    .transform(sanitizeUntrustedJobDescription)
    .refine((val) => val.length >= MIN_JOB_DESCRIPTION_LENGTH, {
      message: `Please provide at least ${MIN_JOB_DESCRIPTION_LENGTH} characters of job description text.`,
    })
    .refine((val) => val.length <= MAX_JOB_DESCRIPTION_LENGTH, {
      message: `Job description must be ${MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()} characters or fewer.`,
    }),
});

export type AnalyzeResumeRequestInput = z.input<
  typeof analyzeResumeRequestSchema
>;
export type AnalyzeResumeRequest = z.output<typeof analyzeResumeRequestSchema>;

export const aiSuggestionSchema = z
  .object({
    id: z.string().trim().min(1, "Suggestion ID is required.").max(64),
    targetSection: z.enum(AI_SUGGESTION_TARGET_SECTIONS),
    experienceIndex: z.number().int().min(0).max(15).optional(),
    bulletIndex: z.number().int().min(0).max(9).optional(),
    sectionLabel: z
      .string()
      .transform(sanitizeResumeText)
      .refine((val) => val.length >= 1 && val.length <= 120, {
        message: "Section label must be between 1 and 120 characters.",
      }),
    originalText: z
      .string()
      .transform(sanitizeResumeText)
      .refine((val) => val.length <= 800, {
        message: "Original text must be 800 characters or fewer.",
      }),
    suggestedText: z
      .string()
      .transform(sanitizeResumeText)
      .refine((val) => val.length >= 1 && val.length <= 800, {
        message: "Suggested text must be between 1 and 800 characters.",
      }),
    rationale: z
      .string()
      .transform(sanitizeResumeText)
      .refine((val) => val.length >= 1 && val.length <= 400, {
        message: "Rationale must be between 1 and 400 characters.",
      }),
    groundedInFact: z
      .string()
      .transform(sanitizeResumeText)
      .refine((val) => val.length >= 1 && val.length <= 320, {
        message: "Grounding note must be between 1 and 320 characters.",
      }),
  })
  .superRefine((item, ctx) => {
    if (item.targetSection === "experience_bullet") {
      if (item.experienceIndex === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["experienceIndex"],
          message:
            "experienceIndex is required for experience_bullet suggestions.",
        });
      }
      if (item.bulletIndex === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["bulletIndex"],
          message: "bulletIndex is required for experience_bullet suggestions.",
        });
      }
      if (item.suggestedText.length > 320) {
        ctx.addIssue({
          code: "custom",
          path: ["suggestedText"],
          message: "Experience bullet suggestions must be 320 characters or fewer.",
        });
      }
    }
  });

export type AiSuggestion = z.output<typeof aiSuggestionSchema>;

export const aiAnalysisResponseSchema = z.object({
  overallNote: z
    .string()
    .transform(sanitizeResumeText)
    .refine((val) => val.length >= 1 && val.length <= 600, {
      message: "Overall note must be between 1 and 600 characters.",
    }),
  missingKeywords: z
    .array(
      z
        .string()
        .transform(sanitizeResumeText)
        .refine((val) => val.length >= 1 && val.length <= 80, {
          message: "Each missing keyword must be between 1 and 80 characters.",
        })
    )
    .max(20)
    .transform(dedupeKeywords)
    .default([]),
  suggestions: z.array(aiSuggestionSchema).max(12).default([]),
});

export type AiAnalysisResponse = z.output<typeof aiAnalysisResponseSchema>;

export const applyAiSuggestionsRequestSchema = z.object({
  resumeId: z.string().uuid("Please select a valid resume."),
  mode: z.enum(APPLY_SUGGESTIONS_MODES),
  approvedSuggestions: z
    .array(aiSuggestionSchema)
    .min(1, "Approve at least one suggestion before applying.")
    .max(12),
  jobTitle: z
    .string()
    .transform(sanitizeResumeText)
    .refine((val) => val.length <= 160, {
      message: "Job title must be 160 characters or fewer.",
    })
    .optional()
    .default(""),
});

export type ApplyAiSuggestionsRequestInput = z.input<
  typeof applyAiSuggestionsRequestSchema
>;

export interface AiTailoringSessionRecord {
  id: string;
  user_id: string;
  resume_id: string;
  job_id: string | null;
  job_title: string;
  job_description_excerpt: string;
  analysis: AiAnalysisResponse;
  created_at: string;
}

export function parseStoredAiAnalysis(raw: unknown): AiAnalysisResponse | null {
  const parsed = aiAnalysisResponseSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/**
 * Pure, immutable diff applicator.
 * Applies ONLY explicitly approved suggestions onto the user's real ResumeContent.
 * - Unapproved suggestions are ignored.
 * - Out-of-bounds experience or bullet indices are safely skipped.
 * - Skills, education, and contact info are NEVER modified (missingKeywords are never injected).
 */
export function applyApprovedSuggestionsToResume(
  content: ResumeContent,
  suggestions: readonly AiSuggestion[],
  approvedIds: ReadonlySet<string> | readonly string[]
): { content: ResumeContent; appliedCount: number } {
  const approvedSet =
    approvedIds instanceof Set ? approvedIds : new Set(approvedIds);

  const next: ResumeContent = {
    contact: {
      ...content.contact,
      links: content.contact.links.map((link) => ({ ...link })),
    },
    summary: content.summary,
    education: content.education.map((edu) => ({ ...edu })),
    experience: content.experience.map((exp) => ({
      ...exp,
      bullets: [...exp.bullets],
    })),
    skills: [...content.skills],
  };

  let appliedCount = 0;

  for (const suggestion of suggestions) {
    if (!approvedSet.has(suggestion.id)) {
      continue;
    }

    if (suggestion.targetSection === "summary") {
      const cleaned = sanitizeResumeText(suggestion.suggestedText).slice(0, 800);
      if (cleaned.length > 0) {
        next.summary = cleaned;
        appliedCount += 1;
      }
      continue;
    }

    if (suggestion.targetSection === "experience_bullet") {
      const expIdx = suggestion.experienceIndex;
      const bulletIdx = suggestion.bulletIndex;

      if (
        typeof expIdx !== "number" ||
        typeof bulletIdx !== "number" ||
        !Number.isInteger(expIdx) ||
        !Number.isInteger(bulletIdx)
      ) {
        continue;
      }

      const targetExp = next.experience[expIdx];
      if (!targetExp) {
        continue;
      }

      if (bulletIdx < 0 || bulletIdx >= targetExp.bullets.length) {
        continue;
      }

      const cleaned = sanitizeResumeText(suggestion.suggestedText).slice(0, 320);
      if (cleaned.length > 0) {
        targetExp.bullets[bulletIdx] = cleaned;
        appliedCount += 1;
      }
    }
  }

  return {
    content: resumeContentSchema.parse(next),
    appliedCount,
  };
}
