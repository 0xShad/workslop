import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import {
  acquireDailySyncLock,
  getLastDailySyncDate,
  getManilaDateStamp,
  releaseDailySyncLock,
  setCachedActiveJobs,
  setLastDailySyncDate,
} from "@/lib/jobs/cache";
import {
  discoverDailyPhJobsWithGemini,
  GEMINI_SOURCE_NAME,
  GEMINI_SOURCE_SLUG,
  type CategoryDiscoveryOutcome,
} from "@/lib/jobs/gemini-discover";
import { normalizeIngestBatch } from "@/lib/jobs/ingest";
import type { JobListingRecord } from "@/lib/jobs/schemas";
import { createAdminClient } from "@/lib/supabase/admin";

const JOB_LISTING_SELECT =
  "id, source_id, external_id, title, company, location, country_code, work_mode, employment_type, salary_min, salary_max, currency, required_skills, nice_to_have_skills, description, apply_url, posted_at, is_active, created_at, job_sources ( name, slug )";

interface RawHydratedRow extends JobListingRecord {
  job_sources?:
    | { name: string; slug: string }
    | Array<{ name: string; slug: string }>
    | null;
}

function hydrateRow(row: RawHydratedRow): JobListingRecord {
  const sourceRel = Array.isArray(row.job_sources)
    ? row.job_sources[0]
    : row.job_sources;

  return {
    id: row.id,
    source_id: row.source_id,
    source_name: sourceRel?.name ?? GEMINI_SOURCE_NAME,
    source_slug: sourceRel?.slug ?? GEMINI_SOURCE_SLUG,
    external_id: row.external_id,
    title: row.title,
    company: row.company,
    location: row.location,
    country_code: row.country_code,
    work_mode: row.work_mode,
    employment_type: row.employment_type,
    salary_min: row.salary_min,
    salary_max: row.salary_max,
    currency: row.currency,
    required_skills: row.required_skills ?? [],
    nice_to_have_skills: row.nice_to_have_skills ?? [],
    description: row.description ?? "",
    apply_url: row.apply_url ?? "",
    posted_at: row.posted_at,
    is_active: row.is_active,
    created_at: row.created_at,
  };
}

export interface RunDailyJobsSyncOptions {
  force?: boolean;
  now?: Date;
}

export interface RunDailyJobsSyncResult {
  ok: boolean;
  skipped?: boolean;
  skipReason?: "already_synced_today" | "sync_in_progress";
  keptExistingListings?: boolean;
  dateStampPht: string;
  discoveredCount: number;
  upsertedCount: number;
  filteredOutCount: number;
  rejectedCount: number;
  deactivatedPreviousCount: number;
  cachedInRedis: boolean;
  categories: CategoryDiscoveryOutcome[];
  syncedAt: string;
  error?: string;
}

export async function runDailyJobsSync(
  options: RunDailyJobsSyncOptions = {}
): Promise<RunDailyJobsSyncResult> {
  const now = options.now ?? new Date();
  const nowIso = now.toISOString();
  const todayPht = getManilaDateStamp(now);

  if (!options.force) {
    const lastRunDate = await getLastDailySyncDate();
    if (lastRunDate === todayPht) {
      return {
        ok: true,
        skipped: true,
        skipReason: "already_synced_today",
        dateStampPht: todayPht,
        discoveredCount: 0,
        upsertedCount: 0,
        filteredOutCount: 0,
        rejectedCount: 0,
        deactivatedPreviousCount: 0,
        cachedInRedis: true,
        categories: [],
        syncedAt: nowIso,
      };
    }
  }

  const lockAcquired = await acquireDailySyncLock();
  if (!lockAcquired) {
    return {
      ok: true,
      skipped: true,
      skipReason: "sync_in_progress",
      dateStampPht: todayPht,
      discoveredCount: 0,
      upsertedCount: 0,
      filteredOutCount: 0,
      rejectedCount: 0,
      deactivatedPreviousCount: 0,
      cachedInRedis: false,
      categories: [],
      syncedAt: nowIso,
    };
  }

  try {
    const discovery = await discoverDailyPhJobsWithGemini({ now });

    if (!discovery.ok || discovery.jobs.length === 0) {
      return {
        ok: false,
        keptExistingListings: true,
        dateStampPht: todayPht,
        discoveredCount: discovery.jobs.length,
        upsertedCount: 0,
        filteredOutCount: 0,
        rejectedCount: 0,
        deactivatedPreviousCount: 0,
        cachedInRedis: false,
        categories: discovery.categories,
        syncedAt: nowIso,
        error:
          discovery.error ??
          "Gemini discovery returned no valid job listings; existing listings kept.",
      };
    }

    const { normalized, filteredOutCount, rejected } = normalizeIngestBatch(
      discovery.jobs,
      "PH"
    );

    // Safety guard: never wipe yesterday's listings if normalization leaves 0 valid jobs.
    if (normalized.length === 0) {
      return {
        ok: false,
        keptExistingListings: true,
        dateStampPht: todayPht,
        discoveredCount: discovery.jobs.length,
        upsertedCount: 0,
        filteredOutCount,
        rejectedCount: rejected.length,
        deactivatedPreviousCount: 0,
        cachedInRedis: false,
        categories: discovery.categories,
        syncedAt: nowIso,
        error:
          "All discovered listings were filtered out or failed validation; existing listings kept.",
      };
    }

    let supabase;
    try {
      supabase = createAdminClient();
    } catch {
      return {
        ok: false,
        keptExistingListings: true,
        dateStampPht: todayPht,
        discoveredCount: discovery.jobs.length,
        upsertedCount: 0,
        filteredOutCount,
        rejectedCount: rejected.length,
        deactivatedPreviousCount: 0,
        cachedInRedis: false,
        categories: discovery.categories,
        syncedAt: nowIso,
        error: "Supabase service-role client is not configured.",
      };
    }

    const { data: sourceRow, error: sourceError } = await supabase
      .from("job_sources")
      .upsert(
        {
          slug: GEMINI_SOURCE_SLUG,
          name: GEMINI_SOURCE_NAME,
          region: "PH",
          enabled: true,
          last_synced_at: nowIso,
        },
        { onConflict: "slug" }
      )
      .select("id, slug, name")
      .single();

    if (sourceError || !sourceRow) {
      return {
        ok: false,
        keptExistingListings: true,
        dateStampPht: todayPht,
        discoveredCount: discovery.jobs.length,
        upsertedCount: 0,
        filteredOutCount,
        rejectedCount: rejected.length,
        deactivatedPreviousCount: 0,
        cachedInRedis: false,
        categories: discovery.categories,
        syncedAt: nowIso,
        error: "Failed to register Gemini job source in Supabase.",
      };
    }

    const rowsToUpsert = normalized.map((job) => ({
      source_id: sourceRow.id,
      external_id: job.externalId,
      title: job.title,
      company: job.company,
      location: job.location,
      country_code: job.countryCode,
      work_mode: job.workMode,
      employment_type: job.employmentType,
      salary_min: job.salaryMin,
      salary_max: job.salaryMax,
      currency: job.currency,
      required_skills: job.requiredSkills,
      nice_to_have_skills: job.niceToHaveSkills,
      description: job.description,
      apply_url: job.applyUrl,
      posted_at: job.postedAt ?? nowIso,
      last_seen_at: nowIso,
      is_active: true,
    }));

    const { data: upsertedRows, error: upsertError } = await supabase
      .from("job_listings")
      .upsert(rowsToUpsert, { onConflict: "source_id,external_id" })
      .select("id");

    if (upsertError) {
      return {
        ok: false,
        keptExistingListings: true,
        dateStampPht: todayPht,
        discoveredCount: discovery.jobs.length,
        upsertedCount: 0,
        filteredOutCount,
        rejectedCount: rejected.length,
        deactivatedPreviousCount: 0,
        cachedInRedis: false,
        categories: discovery.categories,
        syncedAt: nowIso,
        error: "Failed to upsert discovered job listings into Supabase.",
      };
    }

    // Daily soft-replace: deactivate previous days' un-renewed listings (and seed rows)
    // while preserving FK integrity for saved_jobs, applications, and ai_tailoring_sessions.
    const { data: deactivatedRows } = await supabase
      .from("job_listings")
      .update({ is_active: false })
      .eq("is_active", true)
      .lt("last_seen_at", nowIso)
      .select("id");

    // Fetch fresh active listings to rewrite Redis cache immediately (cache invalidation + warm).
    const { data: freshActiveRows } = await supabase
      .from("job_listings")
      .select(JOB_LISTING_SELECT)
      .eq("is_active", true)
      .order("posted_at", { ascending: false })
      .limit(250);

    const hydratedActive = (
      (freshActiveRows ?? []) as unknown as RawHydratedRow[]
    ).map(hydrateRow);

    const cachedInRedis = await setCachedActiveJobs(hydratedActive);
    await setLastDailySyncDate(todayPht);

    try {
      revalidateTag(CACHE_TAGS.jobsCatalog, "max");
      revalidatePath("/app/jobs");
      revalidatePath("/app");
    } catch {
      // Safe when invoked outside a Next.js request context (e.g., tests/scripts).
    }

    return {
      ok: true,
      dateStampPht: todayPht,
      discoveredCount: discovery.jobs.length,
      upsertedCount: upsertedRows?.length ?? rowsToUpsert.length,
      filteredOutCount,
      rejectedCount: rejected.length,
      deactivatedPreviousCount: deactivatedRows?.length ?? 0,
      cachedInRedis,
      categories: discovery.categories,
      syncedAt: nowIso,
    };
  } finally {
    await releaseDailySyncLock();
  }
}
