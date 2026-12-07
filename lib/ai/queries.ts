import { cacheLife, cacheTag } from "next/cache";
import {
  CACHE_TAGS,
  PRIVATE_CACHE_LIFE,
  userCacheTag,
} from "@/lib/cache/tags";
import { getAuthenticatedUserFromClaims } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { mapResumeRow } from "@/lib/resumes/queries";
import type { ResumeRecord } from "@/lib/resumes/schema";
import {
  parseStoredAiAnalysis,
  type AiTailoringSessionRecord,
} from "@/lib/ai/schemas";

const RESUME_COLUMNS =
  "id, user_id, title, target_role, template_key, content, pdf_storage_path, is_primary, created_at, updated_at";

const STUDIO_JOB_COLUMNS =
  "id, title, company, location, work_mode, employment_type, required_skills, nice_to_have_skills, description";

const SESSION_COLUMNS =
  "id, user_id, resume_id, job_id, job_title, job_description_excerpt, suggestions, created_at";

export interface StudioJobOption {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: string;
  employmentType: string;
  requiredSkills: string[];
  niceToHaveSkills: string[];
  description: string;
}

export interface AiStudioWorkspaceData {
  resumes: ResumeRecord[];
  jobs: StudioJobOption[];
  recentSessions: AiTailoringSessionRecord[];
  hasGeminiConfigured: boolean;
}

interface RawSessionRow {
  id: string;
  user_id: string;
  resume_id: string;
  job_id: string | null;
  job_title: string;
  job_description_excerpt: string;
  suggestions: unknown;
  created_at: string;
}

interface RawJobRow {
  id: string;
  title: string;
  company: string;
  location: string;
  work_mode: string;
  employment_type: string;
  required_skills: string[] | null;
  nice_to_have_skills: string[] | null;
  description: string | null;
}

export function mapTailoringSessionRow(
  row: RawSessionRow
): AiTailoringSessionRecord | null {
  const analysis = parseStoredAiAnalysis(row.suggestions);
  if (!analysis) return null;

  return {
    id: row.id,
    user_id: row.user_id,
    resume_id: row.resume_id,
    job_id: row.job_id ?? null,
    job_title: row.job_title ?? "",
    job_description_excerpt: row.job_description_excerpt ?? "",
    analysis,
    created_at: row.created_at,
  };
}

export async function getAiStudioWorkspaceData(): Promise<AiStudioWorkspaceData | null> {
  "use cache: private";
  cacheLife(PRIVATE_CACHE_LIFE);

  const supabase = await createClient();
  const user = await getAuthenticatedUserFromClaims(supabase);

  if (!user) return null;

  cacheTag(
    userCacheTag("resumes", user.id),
    userCacheTag("ai-sessions", user.id),
    CACHE_TAGS.jobsCatalog
  );

  const [resumesResult, jobsResult, sessionsResult] = await Promise.all([
    supabase
      .from("resumes")
      .select(RESUME_COLUMNS)
      .eq("user_id", user.id)
      .order("is_primary", { ascending: false })
      .order("updated_at", { ascending: false }),
    supabase
      .from("job_listings")
      .select(STUDIO_JOB_COLUMNS)
      .eq("is_active", true)
      .order("posted_at", { ascending: false })
      .limit(50),
    supabase
      .from("ai_tailoring_sessions")
      .select(SESSION_COLUMNS)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const resumes = (resumesResult.data ?? []).map((row) => mapResumeRow(row));

  const jobs: StudioJobOption[] = (
    (jobsResult.data as RawJobRow[] | null) ?? []
  ).map((row) => ({
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    workMode: row.work_mode,
    employmentType: row.employment_type,
    requiredSkills: row.required_skills ?? [],
    niceToHaveSkills: row.nice_to_have_skills ?? [],
    description: row.description ?? "",
  }));

  const recentSessions = ((sessionsResult.data as RawSessionRow[] | null) ?? [])
    .map(mapTailoringSessionRow)
    .filter((item): item is AiTailoringSessionRecord => item !== null);

  return {
    resumes,
    jobs,
    recentSessions,
    hasGeminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  };
}
