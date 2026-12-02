import {
  normalizedJobListingSchema,
  type NormalizedJobListing,
} from "@/lib/jobs/schemas";

export interface RawCuratedJobPayload {
  externalId: string;
  title: string;
  company: string;
  location?: string;
  countryCode?: string;
  workMode: string;
  employmentType: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  currency?: string;
  requiredSkills?: string[];
  niceToHaveSkills?: string[];
  description?: string;
  applyUrl?: string;
  postedAt?: string;
}

/**
 * Extensible contract for sanctioned public job APIs and curated feeds.
 * Strictly prohibits unauthorized scraping and automatic job applications.
 */
export interface JobSourceAdapter<TRaw = RawCuratedJobPayload> {
  readonly slug: string;
  readonly name: string;
  readonly region: string;
  fetchRaw(): Promise<TRaw[]>;
  normalize(raw: TRaw): NormalizedJobListing | null;
}

export interface JobSyncPayload {
  sourceSlug: string;
  requestedBy?: string;
  triggeredAt?: string;
}

export type JobSyncStatus = "queued" | "running" | "completed" | "failed";

export interface JobSyncEnqueueResult {
  jobId: string;
  sourceSlug: string;
  queuedAt: string;
}

export interface JobSyncRunSummary {
  sourceSlug: string;
  fetchedCount: number;
  normalizedCount: number;
  rejectedCount: number;
  listings: NormalizedJobListing[];
}

/**
 * Worker-ready queue interface.
 * Runs via InProcessJobSyncQueue in Phase 5 and can be backed by Redis + BullMQ
 * workers later with zero domain or UI changes.
 */
export interface JobSyncQueue {
  enqueueSync(payload: JobSyncPayload): Promise<JobSyncEnqueueResult>;
  getStatus(jobId: string): Promise<JobSyncStatus>;
}

export async function runAdapterSync<TRaw>(
  adapter: JobSourceAdapter<TRaw>
): Promise<JobSyncRunSummary> {
  const rawItems = await adapter.fetchRaw();
  const listings: NormalizedJobListing[] = [];
  let rejectedCount = 0;

  for (const raw of rawItems) {
    const normalized = adapter.normalize(raw);
    if (normalized) {
      listings.push(normalized);
    } else {
      rejectedCount += 1;
    }
  }

  return {
    sourceSlug: adapter.slug,
    fetchedCount: rawItems.length,
    normalizedCount: listings.length,
    rejectedCount,
    listings,
  };
}

export class InProcessJobSyncQueue implements JobSyncQueue {
  private readonly statuses = new Map<string, JobSyncStatus>();
  private readonly adapters: Map<string, JobSourceAdapter<unknown>>;

  constructor(adapters: ReadonlyArray<JobSourceAdapter<unknown>> = []) {
    this.adapters = new Map(adapters.map((adapter) => [adapter.slug, adapter]));
  }

  async enqueueSync(payload: JobSyncPayload): Promise<JobSyncEnqueueResult> {
    const jobId = `sync_${payload.sourceSlug}_${Date.now()}`;
    const queuedAt = payload.triggeredAt ?? new Date().toISOString();
    this.statuses.set(jobId, "queued");

    const adapter = this.adapters.get(payload.sourceSlug);
    if (!adapter) {
      this.statuses.set(jobId, "failed");
      return { jobId, sourceSlug: payload.sourceSlug, queuedAt };
    }

    this.statuses.set(jobId, "running");
    try {
      await runAdapterSync(adapter);
      this.statuses.set(jobId, "completed");
    } catch {
      this.statuses.set(jobId, "failed");
    }

    return { jobId, sourceSlug: payload.sourceSlug, queuedAt };
  }

  async getStatus(jobId: string): Promise<JobSyncStatus> {
    return this.statuses.get(jobId) ?? "failed";
  }
}

export const CURATED_PH_SEED_PAYLOADS: ReadonlyArray<RawCuratedJobPayload> = [
  {
    externalId: "ph-fe-intern-bgc",
    title: "Frontend Engineering Intern (React & TypeScript)",
    company: "Maya Labs PH",
    location: "BGC, Taguig, Metro Manila",
    countryCode: "PH",
    workMode: "hybrid",
    employmentType: "internship",
    salaryMin: 15000,
    salaryMax: 20000,
    currency: "PHP",
    requiredSkills: ["React", "TypeScript", "Tailwind CSS", "HTML", "CSS", "Git"],
    niceToHaveSkills: ["Next.js", "Figma", "REST APIs"],
    description:
      "Join our consumer web squad in BGC to build accessible, high-craft UI flows for millions of Filipino users.",
    applyUrl: "https://careers.maya.ph",
  },
  {
    externalId: "ph-fs-freshgrad-makati",
    title: "Junior Full-Stack Engineer (Fresh Grad)",
    company: "PayFlow Southeast Asia",
    location: "Makati City, Metro Manila",
    countryCode: "PH",
    workMode: "hybrid",
    employmentType: "full_time",
    salaryMin: 42000,
    salaryMax: 55000,
    currency: "PHP",
    requiredSkills: ["TypeScript", "React", "Node.js", "PostgreSQL", "SQL", "Git"],
    niceToHaveSkills: ["Next.js", "Docker", "Supabase"],
    description:
      "Designed for 2025–2026 CS, IT, and Computer Engineering graduates ready to own full-stack features end-to-end.",
    applyUrl: "https://payflow.ph/careers",
  },
];

export class CuratedPhJobAdapter
  implements JobSourceAdapter<RawCuratedJobPayload>
{
  readonly slug = "ph-curated";
  readonly name = "workslop Curated PH";
  readonly region = "PH";

  private readonly seedItems: ReadonlyArray<RawCuratedJobPayload>;

  constructor(
    seedItems: ReadonlyArray<RawCuratedJobPayload> = CURATED_PH_SEED_PAYLOADS
  ) {
    this.seedItems = seedItems;
  }

  async fetchRaw(): Promise<RawCuratedJobPayload[]> {
    return [...this.seedItems];
  }

  normalize(raw: RawCuratedJobPayload): NormalizedJobListing | null {
    const workModeNormalized = raw.workMode.trim().toLowerCase();
    const employmentTypeNormalized = raw.employmentType
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");

    const parsed = normalizedJobListingSchema.safeParse({
      externalId: raw.externalId,
      title: raw.title,
      company: raw.company,
      location: raw.location ?? "",
      countryCode: (raw.countryCode ?? "PH").toUpperCase(),
      workMode: workModeNormalized,
      employmentType: employmentTypeNormalized,
      salaryMin: raw.salaryMin ?? null,
      salaryMax: raw.salaryMax ?? null,
      currency: (raw.currency ?? "PHP").toUpperCase(),
      requiredSkills: raw.requiredSkills ?? [],
      niceToHaveSkills: raw.niceToHaveSkills ?? [],
      description: raw.description ?? "",
      applyUrl: raw.applyUrl ?? "",
      postedAt: raw.postedAt,
    });

    if (!parsed.success) {
      return null;
    }

    return parsed.data;
  }
}
