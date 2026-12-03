import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";
import type { ExperienceRecord, ProfileRecord } from "@/lib/profile/schemas";
import { matchJobToProfile } from "@/lib/jobs/matcher";
import {
  formatSalaryRange,
  type JobListingRecord,
  type MatchedJobListing,
  type RecommendedJobItem,
} from "@/lib/jobs/schemas";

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

export interface JobsDiscoveryPageData {
  userId: string;
  listings: MatchedJobListing[];
  savedJobIds: string[];
  trackedJobMap: Record<string, string>;
  profileSkillsCount: number;
  loadError: string | null;
}

export async function getAuthenticatedJobsDiscoveryData(): Promise<JobsDiscoveryPageData | null> {
  const profileData = await getAuthenticatedProfileData();
  if (!profileData) return null;

  const { user, profile, experiences } = profileData;
  const supabase = await createClient();

  const [listingsResult, savedResult, trackedResult] = await Promise.all([
    supabase
      .from("job_listings")
      .select(`${JOB_LISTING_COLUMNS}, job_sources ( name, slug )`)
      .eq("is_active", true)
      .order("posted_at", { ascending: false })
      .limit(100),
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

  if (listingsResult.error) {
    return {
      userId: user.id,
      listings: [],
      savedJobIds: [],
      trackedJobMap: {},
      profileSkillsCount,
      loadError:
        "We couldn't load job listings right now. Please refresh or try again shortly.",
    };
  }

  const rows = (listingsResult.data ?? []) as unknown as JobListingRow[];
  const matchedListings: MatchedJobListing[] = rows.map((row) => {
    const job = hydrateJobListing(row);
    const match = matchJobToProfile(job, profile, experiences);
    return { job, match };
  });

  matchedListings.sort((a, b) => {
    if (b.match.score !== a.match.score) {
      return b.match.score - a.match.score;
    }
    return (
      new Date(b.job.posted_at).getTime() - new Date(a.job.posted_at).getTime()
    );
  });

  const savedJobIds = ((savedResult.data ?? []) as Array<{ job_id: string }>).map(
    (row) => row.job_id
  );

  const trackedJobMap: Record<string, string> = {};
  for (const row of (trackedResult.data ?? []) as Array<{
    id: string;
    job_id: string | null;
  }>) {
    if (row.job_id) {
      trackedJobMap[row.job_id] = row.id;
    }
  }

  return {
    userId: user.id,
    listings: matchedListings,
    savedJobIds,
    trackedJobMap,
    profileSkillsCount,
    loadError: null,
  };
}

export async function getDashboardRecommendedJobs(
  profile: ProfileRecord,
  experiences: ExperienceRecord[],
  limit = 3
): Promise<RecommendedJobItem[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("job_listings")
    .select(JOB_LISTING_COLUMNS)
    .eq("is_active", true)
    .order("posted_at", { ascending: false })
    .limit(40);

  if (error || !data) {
    return [];
  }

  const rows = data as JobListingRecord[];
  const scored = rows.map((job) => ({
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
  const supabase = await createClient();

  const [listingsResult, savedResult, resumesResult, sessionsResult] =
    await Promise.all([
      supabase
        .from("job_listings")
        .select("title, work_mode, required_skills, description")
        .eq("is_active", true),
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

  const rows = (listingsResult.data ?? []) as Array<{
    title: string;
    work_mode: string;
    required_skills: string[] | null;
    description: string | null;
  }>;

  const categoryCounts = {
    technology: 0,
    design: 0,
    marketing: 0,
    business: 0,
    data: 0,
    support: 0,
    remote: 0,
  };

  for (const row of rows) {
    const haystack = `${row.title} ${(row.required_skills ?? []).join(" ")} ${row.description ?? ""}`.toLowerCase();
    if (
      /engineer|developer|frontend|backend|full[- ]?stack|react|node|mobile|qa|devops|software|python|typescript/.test(
        haystack
      )
    ) {
      categoryCounts.technology += 1;
    }
    if (/design|ui\/?ux|figma|product design|graphic/.test(haystack)) {
      categoryCounts.design += 1;
    }
    if (/marketing|content|social media|growth|seo|brand/.test(haystack)) {
      categoryCounts.marketing += 1;
    }
    if (/business|operations|finance|hr|account|sales|analyst/.test(haystack)) {
      categoryCounts.business += 1;
    }
    if (/data|analytics|sql|bi|tableau|power bi|machine learning/.test(haystack)) {
      categoryCounts.data += 1;
    }
    if (/support|customer|care|success|service/.test(haystack)) {
      categoryCounts.support += 1;
    }
    if (row.work_mode === "remote") {
      categoryCounts.remote += 1;
    }
  }

  return {
    totalActiveJobs: rows.length,
    savedJobsCount: savedResult.count ?? 0,
    resumesCount: resumesResult.count ?? 0,
    tailoredSessionsCount: sessionsResult.count ?? 0,
    categoryCounts,
  };
}
