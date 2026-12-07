import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminFeedbackClient } from "@/components/admin/admin-feedback-client";
import { requireAdminOrRedirect } from "@/lib/admin/auth";
import { getAdminFeedbackList } from "@/lib/admin/feedback";

export const metadata: Metadata = {
  title: "Feedback · workslop Admin",
  description:
    "Review bug reports, feature suggestions, and general feedback submitted by workslop users.",
};

async function AdminFeedbackContent() {
  await requireAdminOrRedirect();
  const feedback = await getAdminFeedbackList();
  return <AdminFeedbackClient initialFeedback={feedback} />;
}

export default function AdminFeedbackPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
          <div className="h-16 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
          <div className="h-64 animate-pulse rounded-[22px] bg-[var(--surface-cream)]" />
        </div>
      }
    >
      <AdminFeedbackContent />
    </Suspense>
  );
}
