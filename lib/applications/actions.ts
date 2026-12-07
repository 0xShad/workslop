"use server";

import { revalidatePath, updateTag } from "next/cache";
import { userCacheTag } from "@/lib/cache/tags";
import { createClient } from "@/lib/supabase/server";
import {
  addApplicationActivitySchema,
  applicationIdSchema,
  APPLICATION_STATUS_META,
  createApplicationSchema,
  formatStatusTransitionNote,
  shouldAutoSetAppliedAt,
  updateApplicationSchema,
  updateApplicationStatusSchema,
  type AddApplicationActivityInput,
  type ApplicationActivityRecord,
  type ApplicationRecord,
  type ApplicationStatus,
  type CreateApplicationInput,
  type UpdateApplicationInput,
} from "@/lib/applications/schemas";

const APPLICATION_COLUMNS =
  "id, user_id, job_id, company, role_title, location, work_type, job_url, salary_range, status, applied_at, next_reminder_at, notes, created_at, updated_at";

const ACTIVITY_COLUMNS =
  "id, application_id, user_id, type, note, created_at";

export type ApplicationMutationResult =
  | {
      ok: true;
      application: ApplicationRecord;
      activity: ApplicationActivityRecord | null;
    }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type DeleteApplicationResult =
  | { ok: true }
  | { ok: false; error: string };

export type AddActivityResult =
  | { ok: true; activity: ApplicationActivityRecord }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function extractFieldErrors(
  issues: { path: PropertyKey[]; message: string }[]
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

function revalidateApplicationViews(userId: string) {
  updateTag(userCacheTag("applications", userId));
  revalidatePath("/app/applications");
  revalidatePath("/app");
}

export async function createApplicationAction(
  input: CreateApplicationInput
): Promise<ApplicationMutationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to add an application.",
    };
  }

  const parsed = createApplicationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please check the application details.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const appliedAt =
    parsed.data.appliedAt ??
    (shouldAutoSetAppliedAt(parsed.data.status, null)
      ? new Date().toISOString()
      : null);

  const { data: appData, error: appError } = await supabase
    .from("applications")
    .insert({
      user_id: user.id,
      job_id: parsed.data.jobId ?? null,
      company: parsed.data.company,
      role_title: parsed.data.roleTitle,
      location: parsed.data.location,
      work_type: parsed.data.workType,
      job_url: parsed.data.jobUrl,
      salary_range: parsed.data.salaryRange,
      status: parsed.data.status,
      applied_at: appliedAt,
      next_reminder_at: parsed.data.nextReminderAt,
      notes: parsed.data.notes,
    })
    .select(APPLICATION_COLUMNS)
    .single();

  if (appError || !appData) {
    return {
      ok: false,
      error:
        "We couldn't save that application right now. Please try again shortly.",
    };
  }

  const application = appData as ApplicationRecord;
  const stageLabel = APPLICATION_STATUS_META[application.status].label;

  const { data: activityData } = await supabase
    .from("application_activities")
    .insert({
      application_id: application.id,
      user_id: user.id,
      type: "created",
      note: `Added to tracker as ${stageLabel}`,
    })
    .select(ACTIVITY_COLUMNS)
    .single();

  revalidateApplicationViews(user.id);

  return {
    ok: true,
    application,
    activity: (activityData as ApplicationActivityRecord | null) ?? null,
  };
}

export async function updateApplicationAction(
  id: string,
  input: UpdateApplicationInput
): Promise<ApplicationMutationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to update an application.",
    };
  }

  const parsedId = applicationIdSchema.safeParse({ id });
  if (!parsedId.success) {
    return { ok: false, error: "Invalid application identifier." };
  }

  const parsed = updateApplicationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please check the application details.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const { data: existingData, error: existingError } = await supabase
    .from("applications")
    .select("id, status, applied_at")
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingError || !existingData) {
    return {
      ok: false,
      error: "Application not found or you do not have access to it.",
    };
  }

  const prevStatus = existingData.status as ApplicationStatus;
  const prevAppliedAt = (existingData.applied_at as string | null) ?? null;

  const resolvedAppliedAt =
    parsed.data.appliedAt !== null
      ? parsed.data.appliedAt
      : shouldAutoSetAppliedAt(parsed.data.status, prevAppliedAt)
        ? new Date().toISOString()
        : null;

  const { data: updatedData, error: updateError } = await supabase
    .from("applications")
    .update({
      company: parsed.data.company,
      role_title: parsed.data.roleTitle,
      location: parsed.data.location,
      work_type: parsed.data.workType,
      job_url: parsed.data.jobUrl,
      salary_range: parsed.data.salaryRange,
      status: parsed.data.status,
      applied_at: resolvedAppliedAt,
      next_reminder_at: parsed.data.nextReminderAt,
      notes: parsed.data.notes,
    })
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id)
    .select(APPLICATION_COLUMNS)
    .single();

  if (updateError || !updatedData) {
    return {
      ok: false,
      error: "We couldn't save your changes right now. Please try again.",
    };
  }

  const application = updatedData as ApplicationRecord;
  let activity: ApplicationActivityRecord | null = null;

  if (prevStatus !== application.status) {
    const { data: activityData } = await supabase
      .from("application_activities")
      .insert({
        application_id: application.id,
        user_id: user.id,
        type: "status_change",
        note: formatStatusTransitionNote(prevStatus, application.status),
      })
      .select(ACTIVITY_COLUMNS)
      .single();

    activity = (activityData as ApplicationActivityRecord | null) ?? null;
  }

  revalidateApplicationViews(user.id);

  return {
    ok: true,
    application,
    activity,
  };
}

export async function updateApplicationStatusAction(input: {
  id: string;
  status: ApplicationStatus;
}): Promise<ApplicationMutationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to update application status.",
    };
  }

  const parsed = updateApplicationStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid status update.",
    };
  }

  const { data: existingData, error: existingError } = await supabase
    .from("applications")
    .select(APPLICATION_COLUMNS)
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existingError || !existingData) {
    return {
      ok: false,
      error: "Application not found or you do not have access to it.",
    };
  }

  const existing = existingData as ApplicationRecord;
  if (existing.status === parsed.data.status) {
    return {
      ok: true,
      application: existing,
      activity: null,
    };
  }

  const nextAppliedAt = shouldAutoSetAppliedAt(
    parsed.data.status,
    existing.applied_at
  )
    ? new Date().toISOString()
    : existing.applied_at;

  const { data: updatedData, error: updateError } = await supabase
    .from("applications")
    .update({
      status: parsed.data.status,
      applied_at: nextAppliedAt,
    })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select(APPLICATION_COLUMNS)
    .single();

  if (updateError || !updatedData) {
    return {
      ok: false,
      error: "We couldn't update that stage right now. Please try again.",
    };
  }

  const application = updatedData as ApplicationRecord;

  const { data: activityData } = await supabase
    .from("application_activities")
    .insert({
      application_id: application.id,
      user_id: user.id,
      type: "status_change",
      note: formatStatusTransitionNote(existing.status, application.status),
    })
    .select(ACTIVITY_COLUMNS)
    .single();

  revalidateApplicationViews(user.id);

  return {
    ok: true,
    application,
    activity: (activityData as ApplicationActivityRecord | null) ?? null,
  };
}

export async function deleteApplicationAction(
  id: string
): Promise<DeleteApplicationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to delete an application.",
    };
  }

  const parsedId = applicationIdSchema.safeParse({ id });
  if (!parsedId.success) {
    return { ok: false, error: "Invalid application identifier." };
  }

  const { error } = await supabase
    .from("applications")
    .delete()
    .eq("id", parsedId.data.id)
    .eq("user_id", user.id);

  if (error) {
    return {
      ok: false,
      error: "We couldn't delete that application right now. Please try again.",
    };
  }

  revalidateApplicationViews(user.id);

  return { ok: true };
}

export async function addApplicationActivityAction(
  input: AddApplicationActivityInput
): Promise<AddActivityResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to log an activity note.",
    };
  }

  const parsed = addApplicationActivitySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Please check your activity note.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const { data: ownerCheck } = await supabase
    .from("applications")
    .select("id")
    .eq("id", parsed.data.applicationId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!ownerCheck) {
    return {
      ok: false,
      error: "Application not found or you do not have access to it.",
    };
  }

  const { data, error } = await supabase
    .from("application_activities")
    .insert({
      application_id: parsed.data.applicationId,
      user_id: user.id,
      type: parsed.data.type,
      note: parsed.data.note,
    })
    .select(ACTIVITY_COLUMNS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: "We couldn't log that note right now. Please try again.",
    };
  }

  revalidateApplicationViews(user.id);

  return {
    ok: true,
    activity: data as ApplicationActivityRecord,
  };
}
