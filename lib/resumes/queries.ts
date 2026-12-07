import { cacheLife, cacheTag } from "next/cache";
import { PRIVATE_CACHE_LIFE, userCacheTag } from "@/lib/cache/tags";
import { getAuthenticatedUserFromClaims } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import {
  parseResumeContent,
  resumeIdSchema,
  type ResumeRecord,
  type ResumeTemplateKey,
} from "@/lib/resumes/schema";

const RESUME_COLUMNS =
  "id, user_id, title, target_role, template_key, content, pdf_storage_path, is_primary, created_at, updated_at";

interface RawResumeRow {
  id: string;
  user_id: string;
  title: string;
  target_role: string;
  template_key: string;
  content: unknown;
  pdf_storage_path: string | null;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export function mapResumeRow(row: RawResumeRow): ResumeRecord {
  const templateKey: ResumeTemplateKey =
    row.template_key === "modern-minimal" ? "modern-minimal" : "clean-ats";

  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    target_role: row.target_role ?? "",
    template_key: templateKey,
    content: parseResumeContent(row.content),
    pdf_storage_path: row.pdf_storage_path ?? null,
    is_primary: Boolean(row.is_primary),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getUserResumesData(): Promise<{
  resumes: ResumeRecord[];
  defaultTargetRole: string;
  profileFullName: string;
  profileSkillsCount: number;
  profileExperienceCount: number;
} | null> {
  "use cache: private";
  cacheLife(PRIVATE_CACHE_LIFE);

  const supabase = await createClient();
  const user = await getAuthenticatedUserFromClaims(supabase);

  if (!user) return null;

  cacheTag(
    userCacheTag("resumes", user.id),
    userCacheTag("profile", user.id)
  );

  const [resumesResult, profileResult, experiencesResult] = await Promise.all([
    supabase
      .from("resumes")
      .select(RESUME_COLUMNS)
      .eq("user_id", user.id)
      .order("is_primary", { ascending: false })
      .order("updated_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("full_name, target_roles, skills")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("profile_experiences")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  const resumes = ((resumesResult.data as RawResumeRow[] | null) ?? []).map(
    mapResumeRow
  );

  const targetRoles = Array.isArray(profileResult.data?.target_roles)
    ? (profileResult.data.target_roles as string[])
    : [];
  const skills = Array.isArray(profileResult.data?.skills)
    ? (profileResult.data.skills as string[])
    : [];

  return {
    resumes,
    defaultTargetRole: targetRoles[0] ?? "",
    profileFullName:
      typeof profileResult.data?.full_name === "string"
        ? profileResult.data.full_name
        : "",
    profileSkillsCount: skills.length,
    profileExperienceCount: experiencesResult.count ?? 0,
  };
}

export async function getResumeById(id: string): Promise<ResumeRecord | null> {
  "use cache: private";
  cacheLife(PRIVATE_CACHE_LIFE);

  const parsedId = resumeIdSchema.safeParse({ id });
  if (!parsedId.success) return null;

  const supabase = await createClient();
  const user = await getAuthenticatedUserFromClaims(supabase);

  if (!user) return null;

  cacheTag(userCacheTag("resumes", user.id));

  const { data, error } = await supabase
    .from("resumes")
    .select(RESUME_COLUMNS)
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) return null;

  return mapResumeRow(data as RawResumeRow);
}
