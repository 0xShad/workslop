import { z } from "zod";

export const FEEDBACK_CATEGORIES = ["bug", "suggestion", "general"] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_CATEGORY_META: Record<
  FeedbackCategory,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
    dotColor: string;
  }
> = {
  bug: {
    label: "Bug report",
    shortLabel: "Bug",
    description: "Something looks broken, crashed, or behaved unexpectedly.",
    badgeClass:
      "bg-[#fee2e2] text-[#b91c1c] dark:bg-[#3b1c1c] dark:text-[#fca5a5]",
    dotColor: "#ef4444",
  },
  suggestion: {
    label: "Feature suggestion",
    shortLabel: "Suggestion",
    description: "An idea or workflow that would help your job search.",
    badgeClass:
      "bg-[#e8e7ff] text-[#3b34a4] dark:bg-[#25215c] dark:text-[#c7c4ff]",
    dotColor: "#3b34a4",
  },
  general: {
    label: "General feedback",
    shortLabel: "General",
    description: "Design polish, praise, or anything else on your mind.",
    badgeClass:
      "bg-[#dff3e7] text-[#17643a] dark:bg-[#163322] dark:text-[#86efac]",
    dotColor: "#34a45d",
  },
};

export const MAX_FEEDBACK_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_FEEDBACK_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export const submitFeedbackSchema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES),
  title: z
    .string()
    .trim()
    .min(3, "Add a short summary (at least 3 characters).")
    .max(140, "Summary must be 140 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters of detail.")
    .max(3000, "Details must be 3,000 characters or fewer."),
  pagePath: z.string().trim().max(120).optional().default(""),
});

export interface FeedbackSubmissionRecord {
  id: string;
  user_id: string;
  category: FeedbackCategory;
  title: string;
  message: string;
  page_path: string;
  attachment_path: string | null;
  created_at: string;
}
