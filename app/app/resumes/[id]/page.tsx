import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getResumeById } from "@/lib/resumes/queries";
import { ResumeEditor } from "@/components/resumes/resume-editor";

export const metadata: Metadata = {
  title: "Resume Editor · workslop",
  description:
    "Edit your structured resume with live preview and crisp ATS PDF export.",
};

interface ResumeEditorPageProps {
  params: Promise<{ id: string }>;
}

function ResumeEditorSkeleton() {
  return (
    <div className="space-y-5">
      <div className="h-20 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        <div className="space-y-4">
          <div className="h-44 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
          <div className="h-56 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
        </div>
        <div className="h-[680px] animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      </div>
    </div>
  );
}

async function ResumeEditorContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/app/resumes/${encodeURIComponent(id)}`);
  }

  const resume = await getResumeById(id);

  if (!resume) {
    notFound();
  }

  return <ResumeEditor initialResume={resume} />;
}

export default function ResumeEditorPage({ params }: ResumeEditorPageProps) {
  return (
    <Suspense fallback={<ResumeEditorSkeleton />}>
      <ResumeEditorContent params={params} />
    </Suspense>
  );
}
