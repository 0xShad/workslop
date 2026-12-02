import { z } from "zod";

export const APPLICATION_STATUSES = [
  "saved",
  "applied",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type ApplicationStatusFilter = "all" | ApplicationStatus;

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  {
    label: string;
    shortLabel: string;
    dotClass: string;
    badgeClass: string;
  }
> = {
  saved: {
    label: "Saved",
    shortLabel: "Saved",
    dotClass: "bg-[var(--ink-muted)]",
    badgeClass:
      "border-[var(--border-hairline)] bg-[var(--surface-cream)] text-[var(--ink-secondary)]",
  },
  applied: {
    label: "Applied",
    shortLabel: "Applied",
    dotClass: "bg-[var(--accent-primary)]",
    badgeClass:
      "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]",
  },
  interview: {
    label: "Interview",
    shortLabel: "Interview",
    dotClass: "bg-[var(--tone-purple)]",
    badgeClass:
      "border-[var(--tone-purple)]/25 bg-[var(--tone-purple-pale)] text-[var(--tone-purple)]",
  },
  offer: {
    label: "Offer",
    shortLabel: "Offer",
    dotClass: "bg-[var(--status-positive)]",
    badgeClass:
      "border-[var(--status-positive)]/25 bg-[var(--tone-green-pale)] text-[var(--status-positive)]",
  },
  rejected: {
    label: "Rejected",
    shortLabel: "Rejected",
    dotClass: "bg-[var(--status-danger)]",
    badgeClass:
      "border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger)]",
  },
  withdrawn: {
    label: "Withdrawn",
    shortLabel: "Withdrawn",
    dotClass: "bg-[var(--ink-tertiary)]",
    badgeClass:
      "border-[var(--border-hairline)] bg-[var(--surface-stone)]/60 text-[var(--ink-muted)]",
  },
};

export const WORK_TYPE_OPTIONS = [
  { id: "", label: "Not specified" },
  { id: "remote", label: "Remote" },
  { id: "hybrid", label: "Hybrid" },
  { id: "onsite", label: "On-site" },
  { id: "internship", label: "Internship" },
  { id: "full_time", label: "Full-time" },
  { id: "part_time", label: "Part-time" },
] as const;

export const MANUAL_ACTIVITY_TYPES = [
  "note",
  "interview",
  "follow_up",
] as const;

export type ManualActivityType = (typeof MANUAL_ACTIVITY_TYPES)[number];
export type ActivityType = "created" | "status_change" | ManualActivityType;

export interface ApplicationRecord {
  id: string;
  user_id: string;
  job_id: string | null;
  company: string;
  role_title: string;
  location: string;
  work_type: string;
  job_url: string;
  salary_range: string;
  status: ApplicationStatus;
  applied_at: string | null;
  next_reminder_at: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ApplicationActivityRecord {
  id: string;
  application_id: string;
  user_id: string;
  type: string;
  note: string;
  created_at: string;
}

export interface ApplicationStageSummary {
  saved: number;
  applied: number;
  interview: number;
  offer: number;
  rejected: number;
  withdrawn: number;
  closed: number;
  total: number;
}

export interface UpcomingReminderItem {
  id: string;
  company: string;
  roleTitle: string;
  status: ApplicationStatus;
  nextReminderAt: string;
  isOverdue: boolean;
}

export function isSafeJobUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

const safeJobUrlSchema = z
  .string()
  .trim()
  .max(2048, "Job URL is too long.")
  .refine(isSafeJobUrl, {
    message: "Please enter a valid http:// or https:// job link.",
  });

const optionalTimestampSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value, ctx): string | null => {
    if (value === null || value === undefined) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;

    // Support YYYY-MM-DD by interpreting at local noon UTC to avoid off-by-one day shifts
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T12:00:00.000Z`
      : trimmed;

    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) {
      ctx.addIssue({
        code: "custom",
        message: "Please choose a valid date.",
      });
      return z.NEVER;
    }

    return date.toISOString();
  });

export const applicationStatusSchema = z.enum(APPLICATION_STATUSES, {
  error: "Please select a valid application stage.",
});

export const applicationIdSchema = z.object({
  id: z.string().uuid("Invalid application identifier."),
});

export const createApplicationSchema = z.object({
  company: z
    .string()
    .trim()
    .min(1, "Company name is required.")
    .max(120, "Company name must be 120 characters or fewer."),
  roleTitle: z
    .string()
    .trim()
    .min(1, "Role title is required.")
    .max(140, "Role title must be 140 characters or fewer."),
  location: z
    .string()
    .trim()
    .max(120, "Location must be 120 characters or fewer.")
    .default(""),
  workType: z
    .string()
    .trim()
    .max(40, "Work type must be 40 characters or fewer.")
    .default(""),
  jobUrl: safeJobUrlSchema.default(""),
  salaryRange: z
    .string()
    .trim()
    .max(80, "Salary range must be 80 characters or fewer.")
    .default(""),
  status: applicationStatusSchema.default("saved"),
  appliedAt: optionalTimestampSchema.default(null),
  nextReminderAt: optionalTimestampSchema.default(null),
  notes: z
    .string()
    .trim()
    .max(4000, "Notes must be 4,000 characters or fewer.")
    .default(""),
  jobId: z.string().uuid().nullable().optional().default(null),
});

export const updateApplicationSchema = createApplicationSchema;

export const updateApplicationStatusSchema = z.object({
  id: z.string().uuid("Invalid application identifier."),
  status: applicationStatusSchema,
});

export const addApplicationActivitySchema = z.object({
  applicationId: z.string().uuid("Invalid application identifier."),
  type: z.enum(MANUAL_ACTIVITY_TYPES).default("note"),
  note: z
    .string()
    .trim()
    .min(1, "Please write a short note before logging.")
    .max(1000, "Activity note must be 1,000 characters or fewer."),
});

export type CreateApplicationInput = z.input<typeof createApplicationSchema>;
export type CreateApplicationData = z.output<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.input<typeof updateApplicationSchema>;
export type AddApplicationActivityInput = z.input<
  typeof addApplicationActivitySchema
>;

export function summarizeApplications(
  applications: ReadonlyArray<Pick<ApplicationRecord, "status">>
): ApplicationStageSummary {
  const summary: ApplicationStageSummary = {
    saved: 0,
    applied: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
    withdrawn: 0,
    closed: 0,
    total: 0,
  };

  for (const app of applications) {
    if (app.status in summary) {
      summary[app.status] += 1;
      summary.total += 1;
    }
  }

  summary.closed = summary.rejected + summary.withdrawn;
  return summary;
}

export function filterApplications<
  T extends Pick<
    ApplicationRecord,
    "company" | "role_title" | "location" | "notes" | "status"
  >,
>(
  applications: ReadonlyArray<T>,
  options: {
    status?: ApplicationStatusFilter;
    query?: string;
  }
): T[] {
  const status = options.status ?? "all";
  const normalizedQuery = (options.query ?? "").trim().toLowerCase();

  return applications.filter((app) => {
    if (status !== "all" && app.status !== status) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = [app.company, app.role_title, app.location, app.notes]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function getUpcomingReminders(
  applications: ReadonlyArray<
    Pick<
      ApplicationRecord,
      "id" | "company" | "role_title" | "status" | "next_reminder_at"
    >
  >,
  options?: {
    now?: Date;
    limit?: number;
    includeClosed?: boolean;
  }
): UpcomingReminderItem[] {
  const nowMs = (options?.now ?? new Date()).getTime();
  const limit = options?.limit ?? 5;
  const includeClosed = options?.includeClosed ?? false;

  const items: Array<{ item: UpcomingReminderItem; timestamp: number }> = [];

  for (const app of applications) {
    if (!app.next_reminder_at) continue;
    if (
      !includeClosed &&
      (app.status === "rejected" || app.status === "withdrawn")
    ) {
      continue;
    }

    const parsedMs = new Date(app.next_reminder_at).getTime();
    if (Number.isNaN(parsedMs)) continue;

    items.push({
      timestamp: parsedMs,
      item: {
        id: app.id,
        company: app.company,
        roleTitle: app.role_title,
        status: app.status,
        nextReminderAt: app.next_reminder_at,
        isOverdue: parsedMs < nowMs,
      },
    });
  }

  items.sort((a, b) => a.timestamp - b.timestamp);

  return items.slice(0, Math.max(0, limit)).map((entry) => entry.item);
}

export function formatStatusTransitionNote(
  fromStatus: ApplicationStatus,
  toStatus: ApplicationStatus
): string {
  const fromLabel = APPLICATION_STATUS_META[fromStatus].label;
  const toLabel = APPLICATION_STATUS_META[toStatus].label;
  return `Moved from ${fromLabel} to ${toLabel}`;
}

export function shouldAutoSetAppliedAt(
  nextStatus: ApplicationStatus,
  currentAppliedAt: string | null
): boolean {
  if (currentAppliedAt) return false;
  return (
    nextStatus === "applied" ||
    nextStatus === "interview" ||
    nextStatus === "offer"
  );
}

export function formatWorkTypeLabel(workType: string): string {
  const found = WORK_TYPE_OPTIONS.find((option) => option.id === workType);
  if (found && found.id !== "") return found.label;
  return workType.trim();
}
