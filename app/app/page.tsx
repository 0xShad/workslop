import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { ShadrackWalkthrough } from "@/components/walkthrough/shadrack-walkthrough";
import {
  buildDailyGoals,
  getManilaDateKey,
} from "@/lib/dashboard/daily-goals";
import {
  calculateProfileReadiness,
  formatCareerStageLabel,
  formatGreetingName,
} from "@/lib/dashboard/readiness";
import { getDashboardApplicationsSummary } from "@/lib/applications/queries";
import { getDashboardHomeMetrics } from "@/lib/jobs/queries";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";

export const metadata: Metadata = {
  title: "Home · workslop",
  description:
    "Your student job search home dashboard — AI picks, resume toolkit, application journey, and daily goals.",
};

function DashboardSkeleton() {
  return (
    <div className="space-y-5 pb-10">
      <div className="space-y-2 pt-1">
        <div className="h-4 w-36 animate-pulse rounded-full bg-[var(--surface-cream)]" />
        <div className="h-12 w-80 max-w-full animate-pulse rounded-2xl bg-[var(--surface-cream)]" />
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_308px]">
        <div className="h-72 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
        <div className="h-72 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-[20px] bg-[var(--surface-cream)]"
          />
        ))}
      </div>
      <div className="h-24 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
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

  const [
    { stats: applicationStats, upcomingReminders, sentThisWeek, totalApplications },
    homeMetrics,
  ] = await Promise.all([
    getDashboardApplicationsSummary(user.id),
    getDashboardHomeMetrics(user.id),
  ]);

  const todayDateKey = getManilaDateKey();
  const dailyGoals = buildDailyGoals({
    userId: user.id,
    dateKey: todayDateKey,
    savedJobsCount: homeMetrics.savedJobsCount,
    resumesCount: homeMetrics.resumesCount,
    tailoredSessionsCount: homeMetrics.tailoredSessionsCount,
    profileSkillsCount: profile.skills.length,
    sentThisWeek,
    hasUpcomingReminder: upcomingReminders.length > 0,
  });

  return (
    <>
      <DashboardView
        greetingName={greetingName}
        careerStageLabel={careerStageLabel}
        profileLocation={profile.location}
        profileSkills={profile.skills}
        readiness={readiness}
        applicationStats={applicationStats}
        totalApplications={totalApplications}
        sentThisWeek={sentThisWeek}
        upcomingReminders={upcomingReminders}
        homeMetrics={homeMetrics}
        dailyGoals={dailyGoals}
        todayDateKey={todayDateKey}
      />
      <Suspense fallback={null}>
        <ShadrackWalkthrough
          onboardingCompleted={Boolean(profile.onboarding_completed)}
          profile={profile}
        />
      </Suspense>
    </>
  );
}

export default function AppDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
