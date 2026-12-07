"use server";

import { revalidatePath, updateTag } from "next/cache";
import { userCacheTag } from "@/lib/cache/tags";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";
import { mapResumeRow } from "@/lib/resumes/queries";
import {
  buildResumeContentFromProfile,
  createResumeSchema,
  resumeIdSchema,
  updateResumeSchema,
  type CreateResumeInput,
  type ResumeRecord,
  type UpdateResumeInput,
} from "@/lib/resumes/schema";

const RESUME_COLUMNS =
  "id, user_id, title, target_role, template_key, content, pdf_storage_path, is_primary, created_at, updated_at";

export type ResumeMutationResult =
  | { ok: true; resume: ResumeRecord }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type DeleteResumeResult =
  | { ok: true }
  | { ok: false; error: string };

function extractFieldErrors(
  issues: { path: PropertyKey[]; message: string }[]
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".");
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

function revalidateResumeViews(userId: string, id?: string) {
  updateTag(userCacheTag("resumes", userId));
  revalidatePath("/app/resumes");
  revalidatePath("/app");
  if (id) {
    revalidatePath(`/app/resumes/${id}`);
  }
}

export async function createResumeAction(
  input: CreateResumeInput
): Promise<ResumeMutationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to create a resume.",
    };
  }

  const parsed = createResumeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please check the resume details.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const [profileData, existingCountResult] = await Promise.all([
    getAuthenticatedProfileData(),
    supabase
      .from("resumes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  const seededContent = buildResumeContentFromProfile(
    profileData?.profile ?? null,
    profileData?.user.email ?? user.email,
    profileData?.experiences ?? []
  );

  const shouldBePrimary = (existingCountResult.count ?? 0) === 0;

  const { data, error } = await supabase
    .from("resumes")
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      target_role: parsed.data.targetRole,
      template_key: parsed.data.templateKey,
      content: seededContent,
      is_primary: shouldBePrimary,
    })
    .select(RESUME_COLUMNS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: "We couldn't create that resume right now. Please try again.",
    };
  }

  const resume = mapResumeRow(data);
  revalidateResumeViews(user.id, resume.id);

  return { ok: true, resume };
}

export async function duplicateResumeAction(
  id: string
): Promise<ResumeMutationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to duplicate a resume.",
    };
  }

  const parsedId = resumeIdSchema.safeParse({ id });
  if (!parsedId.success) {
    return { ok: false, error: "Invalid resume identifier." };
  }

  const { data: sourceData, error: sourceError } = await supabase
    .from("resumes")
    .select(RESUME_COLUMNS)
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (sourceError || !sourceData) {
    return {
      ok: false,
      error: "Resume not found or you do not have access to it.",
    };
  }

  const source = mapResumeRow(sourceData);
  const copySuffix = " (Copy)";
  const maxBaseLength = 120 - copySuffix.length;
  const copyTitle = `${source.title.slice(0, maxBaseLength).trim()}${copySuffix}`;

  const { data, error } = await supabase
    .from("resumes")
    .insert({
      user_id: user.id,
      title: copyTitle,
      target_role: source.target_role,
      template_key: source.template_key,
      content: source.content,
      pdf_storage_path: null,
      is_primary: false,
    })
    .select(RESUME_COLUMNS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: "We couldn't duplicate that resume right now. Please try again.",
    };
  }

  const resume = mapResumeRow(data);
  revalidateResumeViews(user.id, resume.id);

  return { ok: true, resume };
}

export async function updateResumeAction(
  id: string,
  input: UpdateResumeInput
): Promise<ResumeMutationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to save changes to your resume.",
    };
  }

  const parsedId = resumeIdSchema.safeParse({ id });
  if (!parsedId.success) {
    return { ok: false, error: "Invalid resume identifier." };
  }

  const parsed = updateResumeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please check your resume fields before saving.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const { data, error } = await supabase
    .from("resumes")
    .update({
      title: parsed.data.title,
      target_role: parsed.data.targetRole,
      template_key: parsed.data.templateKey,
      content: parsed.data.content,
    })
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id)
    .select(RESUME_COLUMNS)
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      error: "We couldn't save your resume right now. Please try again.",
    };
  }

  const resume = mapResumeRow(data);
  revalidateResumeViews(user.id, resume.id);

  return { ok: true, resume };
}

export async function setPrimaryResumeAction(
  id: string
): Promise<ResumeMutationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to update your primary resume.",
    };
  }

  const parsedId = resumeIdSchema.safeParse({ id });
  if (!parsedId.success) {
    return { ok: false, error: "Invalid resume identifier." };
  }

  const { data: targetRow } = await supabase
    .from("resumes")
    .select("id")
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!targetRow) {
    return {
      ok: false,
      error: "Resume not found or you do not have access to it.",
    };
  }

  const { error: clearError } = await supabase
    .from("resumes")
    .update({ is_primary: false })
    .eq("user_id", user.id)
    .neq("id", parsedId.data.id);

  if (clearError) {
    return {
      ok: false,
      error: "We couldn't update your primary resume right now.",
    };
  }

  const { data, error } = await supabase
    .from("resumes")
    .update({ is_primary: true })
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id)
    .select(RESUME_COLUMNS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: "We couldn't set that resume as primary right now.",
    };
  }

  const resume = mapResumeRow(data);
  revalidateResumeViews(user.id, resume.id);

  return { ok: true, resume };
}

export async function deleteResumeAction(
  id: string
): Promise<DeleteResumeResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to delete a resume.",
    };
  }

  const parsedId = resumeIdSchema.safeParse({ id });
  if (!parsedId.success) {
    return { ok: false, error: "Invalid resume identifier." };
  }

  const { error } = await supabase
    .from("resumes")
    .delete()
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id);

  if (error) {
    return {
      ok: false,
      error: "We couldn't delete that resume right now. Please try again.",
    };
  }

  revalidateResumeViews(user.id);

  return { ok: true };
}
