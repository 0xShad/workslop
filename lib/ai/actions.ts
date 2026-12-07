"use server";

import { revalidatePath, updateTag } from "next/cache";
import { userCacheTag } from "@/lib/cache/tags";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRecord } from "@/lib/profile/schemas";
import { mapResumeRow } from "@/lib/resumes/queries";
import {
  resumeContentSchema,
  type ResumeRecord,
} from "@/lib/resumes/schema";
import { analyzeResumeWithGemini } from "@/lib/ai/analyze-resume";
import { mapTailoringSessionRow } from "@/lib/ai/queries";
import {
  analyzeResumeRequestSchema,
  applyAiSuggestionsRequestSchema,
  applyApprovedSuggestionsToResume,
  buildJobDescriptionExcerpt,
  type AiAnalysisResponse,
  type AiTailoringSessionRecord,
  type AnalyzeResumeRequestInput,
  type ApplyAiSuggestionsRequestInput,
  type ApplySuggestionsMode,
} from "@/lib/ai/schemas";

const RESUME_COLUMNS =
  "id, user_id, title, target_role, template_key, content, pdf_storage_path, is_primary, created_at, updated_at";

const SESSION_COLUMNS =
  "id, user_id, resume_id, job_id, job_title, job_description_excerpt, suggestions, created_at";

export type AnalyzeResumeActionResult =
  | {
      ok: true;
      analysis: AiAnalysisResponse;
      session: AiTailoringSessionRecord | null;
    }
  | {
      ok: false;
      error: string;
      code?: string;
    };

export type ApplyAiSuggestionsActionResult =
  | {
      ok: true;
      resume: ResumeRecord;
      appliedCount: number;
      mode: ApplySuggestionsMode;
    }
  | {
      ok: false;
      error: string;
    };

export async function analyzeResumeForJobAction(
  input: AnalyzeResumeRequestInput
): Promise<AnalyzeResumeActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to run AI Resume Studio analysis.",
    };
  }

  const parsed = analyzeResumeRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please check your selected resume and job description.",
    };
  }

  const { resumeId, jobId, jobTitle, jobDescription } = parsed.data;

  const [resumeResult, profileResult, jobResult] = await Promise.all([
    supabase
      .from("resumes")
      .select(RESUME_COLUMNS)
      .eq("id", resumeId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select(
        "id, full_name, career_stage, university, degree, graduation_year, location, target_roles, skills, bio, onboarding_completed, created_at, updated_at"
      )
      .eq("id", user.id)
      .maybeSingle(),
    jobId
      ? supabase
          .from("job_listings")
          .select("id, title, company")
          .eq("id", jobId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (resumeResult.error || !resumeResult.data) {
    return {
      ok: false,
      error: "We couldn't find that resume in your account.",
    };
  }

  const resume = mapResumeRow(resumeResult.data);
  const profile = (profileResult.data as ProfileRecord | null) ?? null;

  const verifiedJobId = jobResult.data?.id ?? null;
  const resolvedJobTitle =
    jobTitle ||
    (jobResult.data
      ? `${jobResult.data.title} — ${jobResult.data.company}`
      : "Target Role");

  const aiResult = await analyzeResumeWithGemini({
    resumeTitle: resume.title,
    targetRole: resume.target_role,
    resumeContent: resume.content,
    profile,
    jobTitle: resolvedJobTitle,
    jobDescription,
  });

  if (!aiResult.ok) {
    return {
      ok: false,
      error: aiResult.error,
      code: aiResult.code,
    };
  }

  const { data: sessionRow } = await supabase
    .from("ai_tailoring_sessions")
    .insert({
      user_id: user.id,
      resume_id: resume.id,
      job_id: verifiedJobId,
      job_title: resolvedJobTitle.slice(0, 160),
      job_description_excerpt: buildJobDescriptionExcerpt(jobDescription),
      suggestions: aiResult.analysis,
    })
    .select(SESSION_COLUMNS)
    .maybeSingle();

  const session = sessionRow ? mapTailoringSessionRow(sessionRow) : null;

  updateTag(userCacheTag("ai-sessions", user.id));
  revalidatePath("/app/studio");

  return {
    ok: true,
    analysis: aiResult.analysis,
    session,
  };
}

export async function applyAiSuggestionsAction(
  input: ApplyAiSuggestionsRequestInput
): Promise<ApplyAiSuggestionsActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to update your resume.",
    };
  }

  const parsed = applyAiSuggestionsRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please approve at least one suggestion before applying.",
    };
  }

  const { resumeId, mode, approvedSuggestions, jobTitle } = parsed.data;

  const { data: existingRow, error: fetchError } = await supabase
    .from("resumes")
    .select(RESUME_COLUMNS)
    .eq("id", resumeId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !existingRow) {
    return {
      ok: false,
      error: "Resume not found or you do not have access to it.",
    };
  }

  const existingResume = mapResumeRow(existingRow);
  const approvedIds = approvedSuggestions.map((item) => item.id);

  const { content: nextContent, appliedCount } =
    applyApprovedSuggestionsToResume(
      existingResume.content,
      approvedSuggestions,
      approvedIds
    );

  if (appliedCount === 0) {
    return {
      ok: false,
      error:
        "None of the approved suggestions matched your current resume sections. Please re-run analysis.",
    };
  }

  const validatedContent = resumeContentSchema.parse(nextContent);

  if (mode === "update_existing") {
    const { data: updatedRow, error: updateError } = await supabase
      .from("resumes")
      .update({
        content: validatedContent,
      })
      .eq("id", existingResume.id)
      .eq("user_id", user.id)
      .select(RESUME_COLUMNS)
      .maybeSingle();

    if (updateError || !updatedRow) {
      return {
        ok: false,
        error: "We couldn't update your resume right now. Please try again.",
      };
    }

    const updatedResume = mapResumeRow(updatedRow);
    updateTag(userCacheTag("resumes", user.id));
    revalidatePath("/app/resumes");
    revalidatePath(`/app/resumes/${updatedResume.id}`);
    revalidatePath("/app/studio");
    revalidatePath("/app");

    return {
      ok: true,
      resume: updatedResume,
      appliedCount,
      mode,
    };
  }

  const suffix = jobTitle
    ? ` (${jobTitle.slice(0, 40).trim()})`
    : " (Tailored)";
  const maxBaseLen = Math.max(10, 120 - suffix.length);
  const tailoredTitle = `${existingResume.title.slice(0, maxBaseLen).trim()}${suffix}`;

  const { data: copiedRow, error: insertError } = await supabase
    .from("resumes")
    .insert({
      user_id: user.id,
      title: tailoredTitle,
      target_role: jobTitle ? jobTitle.slice(0, 120) : existingResume.target_role,
      template_key: existingResume.template_key,
      content: validatedContent,
      pdf_storage_path: null,
      is_primary: false,
    })
    .select(RESUME_COLUMNS)
    .single();

  if (insertError || !copiedRow) {
    return {
      ok: false,
      error: "We couldn't save the tailored copy right now. Please try again.",
    };
  }

  const copiedResume = mapResumeRow(copiedRow);
  updateTag(userCacheTag("resumes", user.id));
  revalidatePath("/app/resumes");
  revalidatePath(`/app/resumes/${copiedResume.id}`);
  revalidatePath("/app/studio");
  revalidatePath("/app");

  return {
    ok: true,
    resume: copiedResume,
    appliedCount,
    mode,
  };
}
