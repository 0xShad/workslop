import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DEFAULT_JOBS_PAGE_SIZE,
  getPaginatedJobsForUser,
  MAX_JOBS_PAGE_SIZE,
} from "@/lib/jobs/queries";
import {
  JOB_SORT_OPTIONS,
  JOB_TYPE_FILTERS,
  JOB_WORK_MODES,
} from "@/lib/jobs/schemas";

const jobsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_JOBS_PAGE_SIZE)
    .default(DEFAULT_JOBS_PAGE_SIZE),
  q: z.string().trim().max(160).default(""),
  workMode: z.enum(["all", ...JOB_WORK_MODES]).default("all"),
  type: z.enum(JOB_TYPE_FILTERS).default("all"),
  saved: z
    .enum(["0", "1", "true", "false"])
    .optional()
    .transform((v) => v === "1" || v === "true"),
  sort: z.enum(JOB_SORT_OPTIONS).default("best_match"),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const parsed = jobsQuerySchema.safeParse({
    page: searchParams.get("page") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
    q: searchParams.get("q") ?? undefined,
    workMode: searchParams.get("workMode") ?? undefined,
    type: searchParams.get("type") ?? undefined,
    saved: searchParams.get("saved") ?? undefined,
    sort: searchParams.get("sort") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid query parameters." },
      { status: 400 }
    );
  }

  const data = await getPaginatedJobsForUser({
    page: parsed.data.page,
    pageSize: parsed.data.limit,
    query: parsed.data.q,
    workMode: parsed.data.workMode,
    jobType: parsed.data.type,
    savedOnly: parsed.data.saved,
    sortBy: parsed.data.sort,
  });

  if (!data) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (data.loadError) {
    return NextResponse.json(
      { ok: false, error: data.loadError },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    items: data.items,
    pagination: {
      page: data.page,
      pageSize: data.pageSize,
      totalCount: data.totalCount,
      totalPages: data.totalPages,
      hasNextPage: data.hasNextPage,
      hasPrevPage: data.hasPrevPage,
      totalActiveCount: data.totalActiveCount,
    },
    cacheSource: data.cacheSource,
    savedJobIds: data.savedJobIds,
    trackedJobMap: data.trackedJobMap,
  });
}
