"use server";

import { revalidatePath, updateTag } from "next/cache";
import { userCacheTag } from "@/lib/cache/tags";
import { createClient } from "@/lib/supabase/server";
import { isSafeJobUrl } from "@/lib/applications/schemas";
import {
  formatSalaryRange,
  jobIdSchema,
  type JobListingRecord,
} from "@/lib/jobs/schemas";

export type ToggleSavedJobResult =
  | { ok: true; saved: boolean }
  | { ok: false; error: string };

export type SaveJobToTrackerResult =
  | { ok: true; applicationId: string; alreadyTracked: boolean }
  | { ok: false; error: string };

export async function toggleSavedJobAction(input: {
  jobId: string;
}): Promise<ToggleSavedJobResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "You must be signed in to save jobs." };
  }

  const parsed = jobIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid job identifier." };
  }

  const { data: existing, error: checkError } = await supabase
    .from("saved_jobs")
    .select("job_id")
    .eq("user_id", user.id)
    .eq("job_id", parsed.data.jobId)
    .maybeSingle();

  if (checkError) {
    return {
      ok: false,
      error: "We couldn't update your saved jobs right now. Please try again.",
    };
  }

  if (existing) {
    const { error: deleteError } = await supabase
      .from("saved_jobs")
      .delete()
      .eq("user_id", user.id)
      .eq("job_id", parsed.data.jobId);

    if (deleteError) {
      return {
        ok: false,
        error: "We couldn't remove this saved job right now. Please try again.",
      };
    }

    updateTag(userCacheTag("saved-jobs", user.id));
    revalidatePath("/app/jobs");
    return { ok: true, saved: false };
  }

  const { error: insertError } = await supabase.from("saved_jobs").insert({
    user_id: user.id,
    job_id: parsed.data.jobId,
  });

  if (insertError) {
    return {
      ok: false,
      error: "We couldn't save this job right now. Please try again.",
    };
  }

  updateTag(userCacheTag("saved-jobs", user.id));
  revalidatePath("/app/jobs");
  return { ok: true, saved: true };
}

export async function saveJobToTrackerAction(input: {
  jobId: string;
}): Promise<SaveJobToTrackerResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "You must be signed in to track an application.",
    };
  }

  const parsed = jobIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid job identifier." };
  }

  // Prevent duplicates: check if this job_id is already in the user's tracker
  const { data: existingApp, error: existingError } = await supabase
    .from("applications")
    .select("id")
    .eq("user_id", user.id)
    .eq("job_id", parsed.data.jobId)
    .maybeSingle();

  if (existingError) {
    return {
      ok: false,
      error: "We couldn't check your tracker right now. Please try again.",
    };
  }

  if (existingApp) {
    return {
      ok: true,
      applicationId: existingApp.id as string,
      alreadyTracked: true,
    };
  }

  // Fetch the active job listing
  const { data: jobData, error: jobError } = await supabase
    .from("job_listings")
    .select(
      "id, title, company, location, work_mode, employment_type, salary_min, salary_max, currency, apply_url"
    )
    .eq("id", parsed.data.jobId)
    .eq("is_active", true)
    .maybeSingle();

  if (jobError || !jobData) {
    return {
      ok: false,
      error: "This job listing is no longer available.",
    };
  }

  const job = jobData as Pick<
    JobListingRecord,
    | "id"
    | "title"
    | "company"
    | "location"
    | "work_mode"
    | "employment_type"
    | "salary_min"
    | "salary_max"
    | "currency"
    | "apply_url"
  >;

  const safeUrl = isSafeJobUrl(job.apply_url) ? job.apply_url.trim() : "";
  const salaryRange = formatSalaryRange(
    job.salary_min,
    job.salary_max,
    job.currency
  );

  const { data: insertedApp, error: insertError } = await supabase
    .from("applications")
    .insert({
      user_id: user.id,
      job_id: job.id,
      company: job.company,
      role_title: job.title,
      location: job.location,
      work_type: job.work_mode,
      job_url: safeUrl,
      salary_range: salaryRange,
      status: "saved",
      applied_at: null,
      next_reminder_at: null,
      notes: "Saved from Job Discovery.",
    })
    .select("id")
    .single();

  if (insertError || !insertedApp) {
    return {
      ok: false,
      error: "We couldn't add this job to your tracker right now. Please try again.",
    };
  }

  const applicationId = insertedApp.id as string;

  await supabase.from("application_activities").insert({
    application_id: applicationId,
    user_id: user.id,
    type: "created",
    note: "Saved from Job Discovery as Saved",
  });

  updateTag(userCacheTag("applications", user.id));
  revalidatePath("/app/jobs");
  revalidatePath("/app/applications");
  revalidatePath("/app");

  return {
    ok: true,
    applicationId,
    alreadyTracked: false,
  };
}
