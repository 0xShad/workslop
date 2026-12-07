"use server";

import { revalidatePath, updateTag } from "next/cache";
import { userCacheTag } from "@/lib/cache/tags";
import { createClient } from "@/lib/supabase/server";
import {
  applyExtractedCvRequestSchema,
  buildResumeContentFromExtractedCv,
  MAX_CV_PDF_BYTES,
  type ApplyExtractedCvInput,
  type ExtractedCvData,
} from "@/lib/ai/cv-schemas";
import { parseCvPdfWithGemini } from "@/lib/ai/parse-cv";
import { mapResumeRow } from "@/lib/resumes/queries";
import { normalizeResumeSkills, type ResumeRecord } from "@/lib/resumes/schema";

const RESUME_COLUMNS =
  "id, user_id, title, target_role, template_key, content, pdf_storage_path, is_primary, created_at, updated_at";

export type ExtractCvFromPdfResult =
  | { ok: true; extracted: ExtractedCvData }
  | { ok: false; error: string };

export type ApplyExtractedCvResult =
  | {
      ok: true;
      updatedProfile: boolean;
      addedExperiencesCount: number;
      createdResume: ResumeRecord | null;
    }
  | { ok: false; error: string };

export async function extractCvFromPdfAction(
  formData: FormData
): Promise<ExtractCvFromPdfResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Please sign in to upload and analyze a CV." };
  }

  const rawFile = formData.get("file");
  if (!(rawFile instanceof File) || rawFile.size === 0) {
    return { ok: false, error: "Please choose a PDF file to upload." };
  }

  const isPdfMime =
    rawFile.type === "application/pdf" ||
    rawFile.name.toLowerCase().endsWith(".pdf");

  if (!isPdfMime) {
    return { ok: false, error: "Only PDF files (.pdf) are supported." };
  }

  if (rawFile.size > MAX_CV_PDF_BYTES) {
    return { ok: false, error: "PDF file must be 5 MB or smaller." };
  }

  const arrayBuffer = await rawFile.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Verify PDF magic header (%PDF-)
  const header = buffer.subarray(0, 5).toString("ascii");
  if (header !== "%PDF-") {
    return {
      ok: false,
      error: "That file does not appear to be a valid PDF document.",
    };
  }

  const base64 = buffer.toString("base64");
  return parseCvPdfWithGemini(base64);
}

export async function applyExtractedCvAction(
  input: ApplyExtractedCvInput
): Promise<ApplyExtractedCvResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: "Please sign in to save extracted CV details." };
  }

  const parsed = applyExtractedCvRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Invalid extracted CV payload.",
    };
  }

  const { extracted, updateProfile, createResume, resumeTitle } = parsed.data;
  let updatedProfile = false;
  let addedExperiencesCount = 0;
  let createdResume: ResumeRecord | null = null;

  if (updateProfile) {
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select(
        "full_name, location, university, degree, graduation_year, bio, skills, target_roles"
      )
      .eq("id", user.id)
      .maybeSingle();

    const mergedSkills = normalizeResumeSkills([
      ...(Array.isArray(existingProfile?.skills)
        ? (existingProfile.skills as string[])
        : []),
      ...extracted.skills,
    ]).slice(0, 30);

    const mergedTargetRoles = normalizeResumeSkills([
      ...(Array.isArray(existingProfile?.target_roles)
        ? (existingProfile.target_roles as string[])
        : []),
      ...extracted.targetRoles,
    ]).slice(0, 10);

    const profilePatch: Record<string, unknown> = {
      id: user.id,
      full_name: extracted.fullName || existingProfile?.full_name || "",
      location: extracted.location || existingProfile?.location || "",
      university: extracted.university || existingProfile?.university || "",
      degree: extracted.degree || existingProfile?.degree || "",
      graduation_year:
        extracted.graduationYear ?? existingProfile?.graduation_year ?? null,
      bio: extracted.bio || existingProfile?.bio || "",
      skills: mergedSkills,
      target_roles: mergedTargetRoles,
      onboarding_completed: true,
    };

    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(profilePatch, { onConflict: "id" });

    if (profileError) {
      return {
        ok: false,
        error: "Could not update your Student Profile. Please try again.",
      };
    }

    updatedProfile = true;

    // Insert extracted experiences without creating exact duplicates
    if (extracted.experiences.length > 0) {
      const { data: existingExps } = await supabase
        .from("profile_experiences")
        .select("title, organization")
        .eq("user_id", user.id);

      const existingKeys = new Set(
        (existingExps ?? []).map(
          (row) =>
            `${String(row.title ?? "").toLowerCase().trim()}::${String(
              row.organization ?? ""
            )
              .toLowerCase()
              .trim()}`
        )
      );

      const toInsert = extracted.experiences
        .filter((exp) => {
          const key = `${exp.title.toLowerCase().trim()}::${exp.organization
            .toLowerCase()
            .trim()}`;
          if (existingKeys.has(key)) return false;
          existingKeys.add(key);
          return true;
        })
        .map((exp) => ({
          user_id: user.id,
          type: exp.type,
          title: exp.title,
          organization: exp.organization,
          start_date: exp.startDate,
          end_date: exp.endDate,
          bullets: exp.bullets,
          skills_used: exp.skillsUsed,
        }));

      if (toInsert.length > 0) {
        const { error: expError } = await supabase
          .from("profile_experiences")
          .insert(toInsert);

        if (!expError) {
          addedExperiencesCount = toInsert.length;
        }
      }
    }
  }

  if (createResume) {
    const content = buildResumeContentFromExtractedCv(
      extracted,
      user.email ?? ""
    );

    const { count: existingCount } = await supabase
      .from("resumes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    const isPrimary = (existingCount ?? 0) === 0;
    const finalTitle =
      resumeTitle?.trim() ||
      extracted.suggestedResumeTitle ||
      (extracted.fullName ? `${extracted.fullName} — CV` : "Imported CV");

    const { data: insertedResume, error: resumeError } = await supabase
      .from("resumes")
      .insert({
        user_id: user.id,
        title: finalTitle.slice(0, 120),
        target_role:
          extracted.suggestedTargetRole || extracted.targetRoles[0] || "",
        template_key: "clean-ats",
        content,
        is_primary: isPrimary,
      })
      .select(RESUME_COLUMNS)
      .single();

    if (resumeError || !insertedResume) {
      return {
        ok: false,
        error: "Profile updated, but could not create the new resume.",
      };
    }

    createdResume = mapResumeRow(insertedResume);
  }

  updateTag(userCacheTag("profile", user.id));
  updateTag(userCacheTag("resumes", user.id));
  revalidatePath("/app");
  revalidatePath("/app/profile");
  revalidatePath("/app/settings");
  revalidatePath("/app/resumes");
  revalidatePath("/app/studio");

  return {
    ok: true,
    updatedProfile,
    addedExperiencesCount,
    createdResume,
  };
}
