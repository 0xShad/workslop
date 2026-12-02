import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUserResumesData } from "@/lib/resumes/queries";
import { ResumesLibrary } from "@/components/resumes/resumes-library";

export const metadata: Metadata = {
  title: "Resumes · workslop",
  description:
    "Create, manage, and export ATS-friendly resumes built from your verified profile.",
};

function ResumesSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-24 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-52 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        <div className="h-52 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        <div className="h-52 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      </div>
    </div>
  );
}

async function ResumesContent() {
  const data = await getUserResumesData();

  if (!data) {
    redirect("/login?next=/app/resumes");
  }

  return (
    <ResumesLibrary
      initialResumes={data.resumes}
      defaultTargetRole={data.defaultTargetRole}
      profileFullName={data.profileFullName}
      profileSkillsCount={data.profileSkillsCount}
      profileExperienceCount={data.profileExperienceCount}
    />
  );
}

export default function ResumesPage() {
  return (
    <Suspense fallback={<ResumesSkeleton />}>
      <ResumesContent />
    </Suspense>
  );
}
