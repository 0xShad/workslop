import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  CURATED_SEED_SOURCE_SLUG,
  formatSourceNameFromSlug,
  jobIngestBatchSchema,
  normalizeIngestBatch,
  verifyIngestSecret,
} from "@/lib/jobs/ingest";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const expectedSecret = process.env.N8N_INGEST_SECRET;
  if (!expectedSecret || expectedSecret.trim().length < 8) {
    return NextResponse.json(
      {
        ok: false,
        error: "Job ingestion is not configured on this server.",
      },
      { status: 503 }
    );
  }

  if (!verifyIngestSecret(request.headers, expectedSecret)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsedBatch = jobIngestBatchSchema.safeParse(body);
  if (!parsedBatch.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid ingestion batch payload.",
        details: parsedBatch.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const batch = parsedBatch.data;
  const sourceName =
    batch.sourceName ?? formatSourceNameFromSlug(batch.sourceSlug);
  const now = new Date();
  const nowIso = now.toISOString();

  const { normalized, filteredOutCount, rejected } = normalizeIngestBatch(
    batch.jobs,
    batch.region
  );

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Supabase service-role client is not configured.",
      },
      { status: 503 }
    );
  }

  const { data: sourceRow, error: sourceError } = await supabase
    .from("job_sources")
    .upsert(
      {
        slug: batch.sourceSlug,
        name: sourceName,
        region: batch.region,
        enabled: true,
        last_synced_at: nowIso,
      },
      { onConflict: "slug" }
    )
    .select("id, slug, name")
    .single();

  if (sourceError || !sourceRow) {
    return NextResponse.json(
      {
        ok: false,
        error: "Failed to register job source.",
      },
      { status: 500 }
    );
  }

  let upsertedCount = 0;
  let expiredCount = 0;
  let curatedSeedDeactivated = false;

  if (normalized.length > 0) {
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
      return NextResponse.json(
        {
          ok: false,
          error: "Failed to upsert job listings.",
        },
        { status: 500 }
      );
    }

    upsertedCount = upsertedRows?.length ?? rowsToUpsert.length;

    // Soft-expire unseen listings for this source only when the sync produced valid listings.
    const cutoffIso = new Date(
      now.getTime() - batch.staleTtlDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data: expiredRows } = await supabase
      .from("job_listings")
      .update({ is_active: false })
      .eq("source_id", sourceRow.id)
      .eq("is_active", true)
      .lt("last_seen_at", cutoffIso)
      .select("id");

    expiredCount = expiredRows?.length ?? 0;

    // Deactivate mock ph-curated seed rows once live n8n jobs are flowing.
    if (
      batch.deactivateCuratedSeed &&
      batch.sourceSlug !== CURATED_SEED_SOURCE_SLUG
    ) {
      const { data: curatedSource } = await supabase
        .from("job_sources")
        .select("id")
        .eq("slug", CURATED_SEED_SOURCE_SLUG)
        .maybeSingle();

      if (curatedSource?.id) {
        const { data: deactivatedSeedRows } = await supabase
          .from("job_listings")
          .update({ is_active: false })
          .eq("source_id", curatedSource.id)
          .eq("is_active", true)
          .select("id");

        curatedSeedDeactivated = (deactivatedSeedRows?.length ?? 0) > 0;
      }
    }

    revalidatePath("/app/jobs");
    revalidatePath("/app");
  }

  return NextResponse.json({
    ok: true,
    sourceSlug: sourceRow.slug,
    sourceName: sourceRow.name,
    received: batch.jobs.length,
    upserted: upsertedCount,
    filteredOut: filteredOutCount,
    rejectedCount: rejected.length,
    rejected,
    expired: expiredCount,
    curatedSeedDeactivated,
    syncedAt: nowIso,
  });
}
