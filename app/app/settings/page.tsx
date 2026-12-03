import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SettingsWorkspace } from "@/components/settings/settings-workspace";
import { calculateProfileReadiness } from "@/lib/dashboard/readiness";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";

export const metadata: Metadata = {
  title: "Settings · workslop",
  description:
    "Edit your career profile, education, skills, projects, and workspace preferences.",
};

function SettingsSkeleton() {
  return (
    <div className="space-y-6 pb-12">
      <div className="h-20 w-72 animate-pulse rounded-2xl bg-[var(--surface-cream)]" />
      <div className="h-12 w-80 animate-pulse rounded-full bg-[var(--surface-cream)]" />
      <div className="h-96 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
    </div>
  );
}

async function SettingsContent() {
  const data = await getAuthenticatedProfileData();
  if (!data) {
    redirect("/login");
  }

  const { user, profile, experiences } = data;
  const readiness = calculateProfileReadiness(profile, experiences);

  return (
    <SettingsWorkspace
      profile={profile}
      experiences={experiences}
      email={user.email ?? ""}
      readiness={readiness}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
