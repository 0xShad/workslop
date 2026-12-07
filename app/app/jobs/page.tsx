import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JobsDiscovery } from "@/components/jobs/jobs-discovery";
import {
  DEFAULT_JOBS_PAGE_SIZE,
  getAuthenticatedJobsDiscoveryData,
} from "@/lib/jobs/queries";
import type {
  JobSortOption,
  JobTypeFilter,
  JobWorkModeFilter,
} from "@/lib/jobs/schemas";

export const metadata: Metadata = {
  title: "Jobs · workslop",
  description:
    "Discover Philippine internships, OJT openings, and fresh-grad roles matched transparently to your profile.",
};

interface JobsPageProps {
  searchParams?: Promise<{
    q?: string;
    workMode?: string;
    type?: string;
    saved?: string;
    sort?: string;
    page?: string;
  }>;
}

function JobsSkeleton() {
  return (
    <div className="space-y-5">
      <div className="h-36 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="h-28 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <div className="h-40 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
          <div className="h-40 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
          <div className="h-40 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        </div>
        <div className="hidden h-[540px] animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] lg:col-span-7 lg:block" />
      </div>
    </div>
  );
}

async function JobsContent({ searchParams }: JobsPageProps) {
  const resolvedParams = (await searchParams) ?? {};
  const query = resolvedParams.q ?? "";
  const workMode: JobWorkModeFilter =
    resolvedParams.workMode === "remote" ||
    resolvedParams.workMode === "hybrid" ||
    resolvedParams.workMode === "onsite"
      ? resolvedParams.workMode
      : "all";
  const jobType: JobTypeFilter =
    resolvedParams.type === "internship_ojt" ||
    resolvedParams.type === "fresh_grad"
      ? resolvedParams.type
      : "all";
  const savedOnly = resolvedParams.saved === "1";
  const sortBy: JobSortOption =
    resolvedParams.sort === "newest" ? "newest" : "best_match";
  const parsedPage = Number.parseInt(resolvedParams.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const data = await getAuthenticatedJobsDiscoveryData({
    page,
    pageSize: DEFAULT_JOBS_PAGE_SIZE,
    query,
    workMode,
    jobType,
    savedOnly,
    sortBy,
  });

  if (!data) {
    redirect("/login");
  }

  return (
    <JobsDiscovery
      initialListings={data.listings}
      initialPage={data.page}
      initialPageSize={data.pageSize}
      initialTotalCount={data.totalCount}
      initialTotalPages={data.totalPages}
      initialSavedJobIds={data.savedJobIds}
      initialTrackedJobMap={data.trackedJobMap}
      profileSkillsCount={data.profileSkillsCount}
      initialLoadError={data.loadError}
    />
  );
}

export default function JobsPage(props: JobsPageProps) {
  return (
    <Suspense fallback={<JobsSkeleton />}>
      <JobsContent {...props} />
    </Suspense>
  );
}
