import { z } from "zod";
import { isSafeJobUrl } from "@/lib/applications/schemas";

export const JOB_WORK_MODES = ["onsite", "hybrid", "remote"] as const;
export type JobWorkMode = (typeof JOB_WORK_MODES)[number];
export type JobWorkModeFilter = "all" | JobWorkMode;

export const JOB_EMPLOYMENT_TYPES = [
  "internship",
  "ojt",
  "full_time",
  "part_time",
  "contract",
] as const;
export type JobEmploymentType = (typeof JOB_EMPLOYMENT_TYPES)[number];

export const JOB_TYPE_FILTERS = ["all", "internship_ojt", "fresh_grad"] as const;
export type JobTypeFilter = (typeof JOB_TYPE_FILTERS)[number];

export const JOB_SORT_OPTIONS = ["best_match", "newest"] as const;
export type JobSortOption = (typeof JOB_SORT_OPTIONS)[number];

export const WORK_MODE_META: Record<
  JobWorkMode,
  { label: string; shortLabel: string }
> = {
  remote: { label: "Remote", shortLabel: "Remote" },
  hybrid: { label: "Hybrid", shortLabel: "Hybrid" },
  onsite: { label: "On-site", shortLabel: "On-site" },
};

export const EMPLOYMENT_TYPE_META: Record<
  JobEmploymentType,
  { label: string; shortLabel: string }
> = {
  internship: { label: "Internship", shortLabel: "Internship" },
  ojt: { label: "OJT", shortLabel: "OJT" },
  full_time: { label: "Fresh Grad / Full-time", shortLabel: "Full-time" },
  part_time: { label: "Part-time", shortLabel: "Part-time" },
  contract: { label: "Contract", shortLabel: "Contract" },
};

export interface JobSourceRecord {
  id: string;
  slug: string;
  name: string;
  region: string;
  enabled: boolean;
  last_synced_at: string | null;
  created_at: string;
}

export interface JobListingRecord {
  id: string;
  source_id: string;
  source_name?: string;
  source_slug?: string;
  external_id: string;
  title: string;
  company: string;
  location: string;
  country_code: string;
  work_mode: JobWorkMode;
  employment_type: JobEmploymentType;
  salary_min: number | null;
  salary_max: number | null;
  currency: string;
  required_skills: string[];
  nice_to_have_skills: string[];
  description: string;
  apply_url: string;
  posted_at: string;
  is_active: boolean;
  created_at: string;
}

export interface JobMatchBreakdown {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  matchedNiceToHave: string[];
  reasons: string[];
}

export interface MatchedJobListing {
  job: JobListingRecord;
  match: JobMatchBreakdown;
}

export interface RecommendedJobItem {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: JobWorkMode;
  employmentType: JobEmploymentType;
  salaryRange: string;
  score: number;
  matchedSkills: string[];
  primaryReason: string;
}

export interface JobFilterState {
  query: string;
  workMode: JobWorkModeFilter;
  jobType: JobTypeFilter;
  savedOnly: boolean;
  sortBy: JobSortOption;
}

export const jobIdSchema = z.object({
  jobId: z.string().uuid("Invalid job identifier."),
});

export const jobFilterSchema = z.object({
  query: z.string().trim().max(160).default(""),
  workMode: z.enum(["all", ...JOB_WORK_MODES]).default("all"),
  jobType: z.enum(JOB_TYPE_FILTERS).default("all"),
  savedOnly: z.boolean().default(false),
  sortBy: z.enum(JOB_SORT_OPTIONS).default("best_match"),
});

export const normalizedJobListingSchema = z.object({
  externalId: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(160),
  company: z.string().trim().min(1).max(120),
  location: z.string().trim().max(140).default(""),
  countryCode: z.string().trim().min(2).max(4).default("PH"),
  workMode: z.enum(JOB_WORK_MODES),
  employmentType: z.enum(JOB_EMPLOYMENT_TYPES),
  salaryMin: z.number().int().nonnegative().nullable().default(null),
  salaryMax: z.number().int().nonnegative().nullable().default(null),
  currency: z.string().trim().min(3).max(6).default("PHP"),
  requiredSkills: z.array(z.string().trim().min(1).max(60)).max(25).default([]),
  niceToHaveSkills: z.array(z.string().trim().min(1).max(60)).max(25).default([]),
  description: z.string().trim().max(8000).default(""),
  applyUrl: z
    .string()
    .trim()
    .max(2048)
    .refine(isSafeJobUrl, {
      message: "Apply URL must be a valid http:// or https:// URL.",
    })
    .default(""),
  postedAt: z.string().datetime().optional(),
});

export type NormalizedJobListing = z.output<typeof normalizedJobListingSchema>;

export function formatWorkModeLabel(mode: JobWorkMode): string {
  return WORK_MODE_META[mode]?.label ?? mode;
}

export function formatEmploymentTypeLabel(type: JobEmploymentType): string {
  return EMPLOYMENT_TYPE_META[type]?.shortLabel ?? type;
}

export function formatSalaryRange(
  salaryMin: number | null,
  salaryMax: number | null,
  currency = "PHP"
): string {
  if (salaryMin === null && salaryMax === null) {
    return "";
  }

  const symbol = currency.toUpperCase() === "PHP" ? "₱" : `${currency.toUpperCase()} `;
  const formatAmount = (val: number) => val.toLocaleString("en-PH");

  if (salaryMin !== null && salaryMax !== null) {
    if (salaryMin === salaryMax) {
      return `${symbol}${formatAmount(salaryMin)}/mo`;
    }
    return `${symbol}${formatAmount(salaryMin)} – ${symbol}${formatAmount(salaryMax)}/mo`;
  }

  if (salaryMin !== null) {
    return `From ${symbol}${formatAmount(salaryMin)}/mo`;
  }

  return `Up to ${symbol}${formatAmount(salaryMax as number)}/mo`;
}

export function formatPostedRelative(
  isoDate: string,
  nowMs: number = Date.now()
): string {
  const postedMs = new Date(isoDate).getTime();
  if (Number.isNaN(postedMs)) return "Recently";

  const diffDays = Math.max(0, Math.floor((nowMs - postedMs) / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return "Posted today";
  if (diffDays === 1) return "Posted 1d ago";
  if (diffDays < 30) return `Posted ${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  return `Posted ${diffMonths}mo ago`;
}

export function filterAndSortMatchedJobs(
  items: ReadonlyArray<MatchedJobListing>,
  filters: Partial<JobFilterState>,
  savedJobIds?: ReadonlySet<string>
): MatchedJobListing[] {
  const query = (filters.query ?? "").trim().toLowerCase();
  const workMode = filters.workMode ?? "all";
  const jobType = filters.jobType ?? "all";
  const savedOnly = filters.savedOnly ?? false;
  const sortBy = filters.sortBy ?? "best_match";

  const filtered = items.filter(({ job }) => {
    if (savedOnly && savedJobIds && !savedJobIds.has(job.id)) {
      return false;
    }

    if (workMode !== "all" && job.work_mode !== workMode) {
      return false;
    }

    if (jobType === "internship_ojt") {
      if (job.employment_type !== "internship" && job.employment_type !== "ojt") {
        return false;
      }
    } else if (jobType === "fresh_grad") {
      if (
        job.employment_type !== "full_time" &&
        job.employment_type !== "part_time" &&
        job.employment_type !== "contract"
      ) {
        return false;
      }
    }

    if (!query) return true;

    const haystack = [
      job.title,
      job.company,
      job.location,
      ...job.required_skills,
      ...job.nice_to_have_skills,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });

  const sorted = [...filtered];
  if (sortBy === "newest") {
    sorted.sort((a, b) => {
      const timeDiff =
        new Date(b.job.posted_at).getTime() - new Date(a.job.posted_at).getTime();
      if (timeDiff !== 0) return timeDiff;
      return b.match.score - a.match.score;
    });
  } else {
    sorted.sort((a, b) => {
      if (b.match.score !== a.match.score) {
        return b.match.score - a.match.score;
      }
      return (
        new Date(b.job.posted_at).getTime() - new Date(a.job.posted_at).getTime()
      );
    });
  }

  return sorted;
}
