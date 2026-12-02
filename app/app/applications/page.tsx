import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ApplicationTracker } from "@/components/applications/application-tracker";
import { getAuthenticatedApplicationsData } from "@/lib/applications/queries";

export const metadata: Metadata = {
  title: "Applications · workslop",
  description:
    "Track your internship and job applications, move pipeline stages, and stay on top of interview reminders.",
};

function ApplicationsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-44 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="h-20 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="space-y-3.5">
        <div className="h-36 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        <div className="h-36 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      </div>
    </div>
  );
}

async function ApplicationsContent() {
  const data = await getAuthenticatedApplicationsData();
  if (!data) {
    redirect("/login");
  }

  return (
    <ApplicationTracker
      initialApplications={data.applications}
      initialActivitiesByApplicationId={data.activitiesByApplicationId}
      initialLoadError={data.loadError}
    />
  );
}

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<ApplicationsSkeleton />}>
      <ApplicationsContent />
    </Suspense>
  );
}
