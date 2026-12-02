import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";

export const metadata: Metadata = {
  title: "Profile · workslop",
  description:
    "Manage your student profile, skills, education, projects, and internships.",
};

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-[520px] animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="h-64 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
    </div>
  );
}

async function ProfileContent() {
  const data = await getAuthenticatedProfileData();
  if (!data) {
    redirect("/login");
  }

  return (
    <ProfileEditor
      initialProfile={data.profile}
      initialExperiences={data.experiences}
      userEmail={data.user.email}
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
