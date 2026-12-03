import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileShowcase } from "@/components/profile/profile-showcase";
import {
  calculateProfileReadiness,
  formatCareerStageLabel,
  getUserInitials,
} from "@/lib/dashboard/readiness";
import {
  getAuthenticatedProfileData,
  getProfileActivityMetrics,
} from "@/lib/profile/queries";

export const metadata: Metadata = {
  title: "My Profile · workslop",
  description:
    "Your workslop Career Pass, 4-week application activity, self-assessed career skills, and profile editor.",
};

function ProfileSkeleton() {
  return (
    <div className="space-y-8 pb-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[276px_minmax(0,1fr)]">
        <div className="mx-auto h-96 w-[252px] animate-pulse rounded-[20px] bg-[var(--surface-cream)] lg:mx-0" />
        <div className="space-y-6 pt-2">
          <div className="h-20 animate-pulse rounded-2xl bg-[var(--surface-cream)]" />
          <div className="h-56 animate-pulse rounded-2xl bg-[var(--surface-cream)]" />
        </div>
      </div>
      <div className="h-44 animate-pulse rounded-2xl bg-[var(--surface-cream)]" />
    </div>
  );
}

async function ProfileContent() {
  const data = await getAuthenticatedProfileData();
  if (!data) {
    redirect("/login");
  }

  const { user, profile, experiences } = data;
  const [activity] = await Promise.all([getProfileActivityMetrics(user.id)]);
  const readiness = calculateProfileReadiness(profile, experiences);
  const displayName =
    profile.full_name.trim() ||
    user.fullNameMeta.trim() ||
    user.email?.split("@")[0] ||
    "Student";
  const initials = getUserInitials(displayName, user.email);
  const statusLabel =
    formatCareerStageLabel(profile.career_stage) ?? "Student";

  return (
    <ProfileShowcase
      userId={user.id}
      email={user.email ?? ""}
      initials={initials}
      statusLabel={statusLabel}
      profile={profile}
      experiences={experiences}
      readiness={readiness}
      totalApplications={activity.totalApplications}
      interviewCount={activity.interviewCount}
      activityTimestamps={activity.activityTimestamps}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
