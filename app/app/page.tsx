import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import {
  calculateProfileReadiness,
  formatCareerStageLabel,
  formatGreetingName,
} from "@/lib/dashboard/readiness";
import { getDashboardApplicationsSummary } from "@/lib/applications/queries";
import { getDashboardRecommendedJobs } from "@/lib/jobs/queries";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";

export const metadata: Metadata = {
  title: "Dashboard · workslop",
  description:
    "Your student job search dashboard — profile readiness, applications, and reminders.",
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-36 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-80 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] lg:col-span-7" />
        <div className="space-y-6 lg:col-span-5">
          <div className="h-56 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
          <div className="h-44 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="h-40 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        <div className="h-40 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        <div className="h-40 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const data = await getAuthenticatedProfileData();
  if (!data) {
    redirect("/login");
  }

  const { user, profile, experiences } = data;
  const greetingName = formatGreetingName({
    fullName: profile.full_name,
    fullNameMeta: user.fullNameMeta,
    email: user.email,
  });
  const careerStageLabel = formatCareerStageLabel(profile.career_stage);
  const readiness = calculateProfileReadiness(profile, experiences);
  const [{ stats: applicationStats, upcomingReminders }, recommendedJobs] =
    await Promise.all([
      getDashboardApplicationsSummary(user.id),
      getDashboardRecommendedJobs(profile, experiences, 3),
    ]);

  return (
    <DashboardView
      greetingName={greetingName}
      careerStageLabel={careerStageLabel}
      onboardingCompleted={profile.onboarding_completed}
      readiness={readiness}
      applicationStats={applicationStats}
      upcomingReminders={upcomingReminders}
      recommendedJobs={recommendedJobs}
      skillsCount={profile.skills.length}
      experiencesCount={experiences.length}
    />
  );
}

export default function AppDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
