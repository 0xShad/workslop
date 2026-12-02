import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAiStudioWorkspaceData } from "@/lib/ai/queries";
import { StudioWorkspace } from "@/components/studio/studio-workspace";

export const metadata: Metadata = {
  title: "AI Studio · workslop",
  description:
    "Tailor your resume truthfully to specific job descriptions using Gemini with side-by-side human-in-the-loop approval.",
};

interface StudioPageProps {
  searchParams: Promise<{ job?: string }>;
}

function StudioSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-40 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="h-72 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="h-36 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
    </div>
  );
}

async function StudioContent({
  searchParams,
}: {
  searchParams: Promise<{ job?: string }>;
}) {
  const [data, resolvedParams] = await Promise.all([
    getAiStudioWorkspaceData(),
    searchParams,
  ]);

  if (!data) {
    redirect("/login?next=/app/studio");
  }

  const initialJobId =
    typeof resolvedParams.job === "string" && resolvedParams.job.trim()
      ? resolvedParams.job.trim()
      : null;

  return (
    <StudioWorkspace
      initialResumes={data.resumes}
      jobs={data.jobs}
      initialSessions={data.recentSessions}
      initialJobId={initialJobId}
      hasGeminiConfigured={data.hasGeminiConfigured}
    />
  );
}

export default function StudioPage({ searchParams }: StudioPageProps) {
  return (
    <Suspense fallback={<StudioSkeleton />}>
      <StudioContent searchParams={searchParams} />
    </Suspense>
  );
}
