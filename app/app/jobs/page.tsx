import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JobsDiscovery } from "@/components/jobs/jobs-discovery";
import { getAuthenticatedJobsDiscoveryData } from "@/lib/jobs/queries";

export const metadata: Metadata = {
  title: "Jobs · workslop",
  description:
    "Discover Philippine internships, OJT openings, and fresh-grad roles matched transparently to your profile.",
};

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

async function JobsContent() {
  const data = await getAuthenticatedJobsDiscoveryData();
  if (!data) {
    redirect("/login");
  }

  return (
    <JobsDiscovery
      initialListings={data.listings}
      initialSavedJobIds={data.savedJobIds}
      initialTrackedJobMap={data.trackedJobMap}
      profileSkillsCount={data.profileSkillsCount}
      initialLoadError={data.loadError}
    />
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<JobsSkeleton />}>
      <JobsContent />
    </Suspense>
  );
}
