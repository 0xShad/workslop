import { cacheLife, cacheTag } from "next/cache";
import {
  CACHE_TAGS,
  PRIVATE_CACHE_LIFE,
  userCacheTag,
} from "@/lib/cache/tags";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";
import type { ExperienceRecord, ProfileRecord } from "@/lib/profile/schemas";
import {
  computeJobCategoryCounts,
  getCachedActiveJobs,
  getCachedDailyJobMetrics,
  setCachedActiveJobs,
} from "@/lib/jobs/cache";
import { matchJobToProfile } from "@/lib/jobs/matcher";
import {
  filterAndSortMatchedJobs,
  formatSalaryRange,
  type JobFilterState,
  type JobListingRecord,
  type MatchedJobListing,
  type RecommendedJobItem,
} from "@/lib/jobs/schemas";

export const DEFAULT_JOBS_PAGE_SIZE = 12;
export const MAX_JOBS_PAGE_SIZE = 50;

const JOB_LISTING_COLUMNS =
  "id, source_id, external_id, title, company, location, country_code, work_mode, employment_type, salary_min, salary_max, currency, required_skills, nice_to_have_skills, description, apply_url, posted_at, is_active, created_at";

interface JobListingRow extends JobListingRecord {
  job_sources?:
    | { name: string; slug: string }
    | Array<{ name: string; slug: string }>
    | null;
}

function hydrateJobListing(row: JobListingRow): JobListingRecord {
  const sourceRel = Array.isArray(row.job_sources)
    ? row.job_sources[0]
    : row.job_sources;

  return {
    id: row.id,
    source_id: row.source_id,
    source_name: sourceRel?.name ?? "Curated Feed",
    source_slug: sourceRel?.slug ?? "ph-curated",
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

async function getSharedActiveJobListingsFromServer(): Promise<{
  listings: JobListingRecord[];
  cacheSource: "redis" | "supabase";
  error: string | null;
}> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.jobsCatalog);

  const cached = await getCachedActiveJobs();
  if (cached) {
    return {
      listings: cached,
      cacheSource: "redis",
      error: null,
    };
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("job_listings")
    .select(`${JOB_LISTING_COLUMNS}, job_sources ( name, slug )`)
    .eq("is_active", true)
    .order("posted_at", { ascending: false })
    .limit(250);

  if (error) {
    return {
      listings: [],
      cacheSource: "supabase",
      error:
        "We couldn't load job listings right now. Please refresh or try again shortly.",
    };
  }

  const hydrated = ((data ?? []) as unknown as JobListingRow[]).map(
    hydrateJobListing
  );

  // Warm the shared daily Redis cache on miss (non-blocking if Redis isn't configured).
  if (hydrated.length > 0) {
    await setCachedActiveJobs(hydrated);
  }

  return {
    listings: hydrated,
    cacheSource: "supabase",
    error: null,
  };
}

export async function getActiveJobListingsCached(): Promise<{
  listings: JobListingRecord[];
  cacheSource: "redis" | "supabase";
  error: string | null;
}> {
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return getSharedActiveJobListingsFromServer();
  }

  const cached = await getCachedActiveJobs();
  if (cached) {
    return {
      listings: cached,
      cacheSource: "redis",
      error: null,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("job_listings")
    .select(`${JOB_LISTING_COLUMNS}, job_sources ( name, slug )`)
    .eq("is_active", true)
    .order("posted_at", { ascending: false })
    .limit(250);

  if (error) {
    return {
      listings: [],
      cacheSource: "supabase",
      error:
        "We couldn't load job listings right now. Please refresh or try again shortly.",
    };
  }

  const hydrated = ((data ?? []) as unknown as JobListingRow[]).map(
    hydrateJobListing
  );

  // Warm the shared daily Redis cache on miss (non-blocking if Redis isn't configured).
  if (hydrated.length > 0) {
    await setCachedActiveJobs(hydrated);
  }

  return {
    listings: hydrated,
    cacheSource: "supabase",
    error: null,
  };
}

export interface PaginatedJobsQueryInput extends Partial<JobFilterState> {
  page?: number;
  pageSize?: number;
}

export interface PaginatedJobsResult {
  userId: string;
  items: MatchedJobListing[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  totalActiveCount: number;
  cacheSource: "redis" | "supabase";
  savedJobIds: string[];
  trackedJobMap: Record<string, string>;
  profileSkillsCount: number;
  loadError: string | null;
}

export async function getPaginatedJobsForUser(
  input: PaginatedJobsQueryInput = {}
): Promise<PaginatedJobsResult | null> {
  "use cache: private";
  cacheLife(PRIVATE_CACHE_LIFE);

  // Fetch Redis/server-cached active jobs in parallel with user auth/profile to eliminate waterfall.
  const [profileData, activeResult] = await Promise.all([
    getAuthenticatedProfileData(),
    getActiveJobListingsCached(),
  ]);
  if (!profileData) return null;

  const { user, profile, experiences } = profileData;
  cacheTag(
    CACHE_TAGS.jobsCatalog,
    userCacheTag("profile", user.id),
    userCacheTag("saved-jobs", user.id),
    userCacheTag("applications", user.id)
  );

  const supabase = await createClient();

  const pageSize = Math.min(
    MAX_JOBS_PAGE_SIZE,
    Math.max(1, Math.floor(input.pageSize ?? DEFAULT_JOBS_PAGE_SIZE))
  );

  const [savedResult, trackedResult] = await Promise.all([
    supabase.from("saved_jobs").select("job_id").eq("user_id", user.id),
    supabase
      .from("applications")
      .select("id, job_id")
      .eq("user_id", user.id)
      .not("job_id", "is", null),
  ]);

  const profileSkillsCount =
    (profile.skills?.length ?? 0) +
    experiences.reduce((acc, exp) => acc + (exp.skills_used?.length ?? 0), 0);

  const savedJobIds = ((savedResult.data ?? []) as Array<{ job_id: string }>).map(
    (row) => row.job_id
  );
  const savedSet = new Set(savedJobIds);

  const trackedJobMap: Record<string, string> = {};
  for (const row of (trackedResult.data ?? []) as Array<{
    id: string;
    job_id: string | null;
  }>) {
    if (row.job_id) {
      trackedJobMap[row.job_id] = row.id;
    }
  }

  if (activeResult.error) {
    return {
      userId: user.id,
      items: [],
      page: 1,
      pageSize,
      totalCount: 0,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
      totalActiveCount: 0,
      cacheSource: activeResult.cacheSource,
      savedJobIds,
      trackedJobMap,
      profileSkillsCount,
      loadError: activeResult.error,
    };
  }

  const matchedListings: MatchedJobListing[] = activeResult.listings.map(
    (job) => ({
      job,
      match: matchJobToProfile(job, profile, experiences),
    })
  );

  const filteredAndSorted = filterAndSortMatchedJobs(
    matchedListings,
    {
      query: input.query ?? "",
      workMode: input.workMode ?? "all",
      jobType: input.jobType ?? "all",
      savedOnly: input.savedOnly ?? false,
      sortBy: input.sortBy ?? "best_match",
    },
    savedSet
  );

  const totalCount = filteredAndSorted.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(
    totalPages,
    Math.max(1, Math.floor(input.page ?? 1))
  );
  const startIndex = (safePage - 1) * pageSize;
  const pageItems = filteredAndSorted.slice(startIndex, startIndex + pageSize);

  return {
    userId: user.id,
    items: pageItems,
    page: safePage,
    pageSize,
    totalCount,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1,
    totalActiveCount: activeResult.listings.length,
    cacheSource: activeResult.cacheSource,
    savedJobIds,
    trackedJobMap,
    profileSkillsCount,
    loadError: null,
  };
}

export interface JobsDiscoveryPageData {
  userId: string;
  listings: MatchedJobListing[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  totalActiveCount: number;
  savedJobIds: string[];
  trackedJobMap: Record<string, string>;
  profileSkillsCount: number;
  loadError: string | null;
}

export async function getAuthenticatedJobsDiscoveryData(
  initialFilters: PaginatedJobsQueryInput = {}
): Promise<JobsDiscoveryPageData | null> {
  const result = await getPaginatedJobsForUser({
    page: initialFilters.page ?? 1,
    pageSize: initialFilters.pageSize ?? DEFAULT_JOBS_PAGE_SIZE,
    query: initialFilters.query ?? "",
    workMode: initialFilters.workMode ?? "all",
    jobType: initialFilters.jobType ?? "all",
    savedOnly: initialFilters.savedOnly ?? false,
    sortBy: initialFilters.sortBy ?? "best_match",
  });

  if (!result) return null;

  return {
    userId: result.userId,
    listings: result.items,
    page: result.page,
    pageSize: result.pageSize,
    totalCount: result.totalCount,
    totalPages: result.totalPages,
    totalActiveCount: result.totalActiveCount,
    savedJobIds: result.savedJobIds,
    trackedJobMap: result.trackedJobMap,
    profileSkillsCount: result.profileSkillsCount,
    loadError: result.loadError,
  };
}

export async function getDashboardRecommendedJobs(
  profile: ProfileRecord,
  experiences: ExperienceRecord[],
  limit = 3
): Promise<RecommendedJobItem[]> {
  const activeResult = await getActiveJobListingsCached();
  if (activeResult.error || activeResult.listings.length === 0) {
    return [];
  }

  const scored = activeResult.listings.slice(0, 60).map((job) => ({
    job,
    match: matchJobToProfile(job, profile, experiences),
  }));

  scored.sort((a, b) => {
    if (b.match.score !== a.match.score) {
      return b.match.score - a.match.score;
    }
    return (
      new Date(b.job.posted_at).getTime() - new Date(a.job.posted_at).getTime()
    );
  });

  return scored.slice(0, Math.max(0, limit)).map(({ job, match }) => ({
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    workMode: job.work_mode,
    employmentType: job.employment_type,
    salaryRange: formatSalaryRange(job.salary_min, job.salary_max, job.currency),
    score: match.score,
    matchedSkills: match.matchedSkills.slice(0, 3),
    primaryReason:
      match.reasons[0] ?? "Explore this opportunity based on your profile",
  }));
}

export interface DashboardJobCategoriesSummary {
  totalActiveJobs: number;
  savedJobsCount: number;
  resumesCount: number;
  tailoredSessionsCount: number;
  categoryCounts: {
    technology: number;
    design: number;
    marketing: number;
    business: number;
    data: number;
    support: number;
    remote: number;
  };
}

export async function getDashboardHomeMetrics(
  userId: string
): Promise<DashboardJobCategoriesSummary> {
  "use cache: private";
  cacheLife(PRIVATE_CACHE_LIFE);
  cacheTag(
    CACHE_TAGS.jobsCatalog,
    userCacheTag("saved-jobs", userId),
    userCacheTag("resumes", userId),
    userCacheTag("ai-sessions", userId)
  );

  const supabase = await createClient();

  const [cachedMetrics, savedResult, resumesResult, sessionsResult] =
    await Promise.all([
      getCachedDailyJobMetrics(),
      supabase
        .from("saved_jobs")
        .select("job_id", { count: "exact", head: true })
        .eq("user_id", userId),
      supabase
        .from("resumes")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
      supabase
        .from("ai_tailoring_sessions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
    ]);

  if (cachedMetrics) {
    return {
      totalActiveJobs: cachedMetrics.totalActiveJobs,
      savedJobsCount: savedResult.count ?? 0,
      resumesCount: resumesResult.count ?? 0,
      tailoredSessionsCount: sessionsResult.count ?? 0,
      categoryCounts: cachedMetrics.categoryCounts,
    };
  }

  const activeResult = await getActiveJobListingsCached();
  const categoryCounts = computeJobCategoryCounts(activeResult.listings);

  return {
    totalActiveJobs: activeResult.listings.length,
    savedJobsCount: savedResult.count ?? 0,
    resumesCount: resumesResult.count ?? 0,
    tailoredSessionsCount: sessionsResult.count ?? 0,
    categoryCounts,
  };
}
