import type { Metadata } from "next";
import { KanbanBoard } from "iconoir-react";
import { WorkspacePlaceholder } from "@/components/app-shell/workspace-placeholder";

export const metadata: Metadata = {
  title: "Applications · workslop",
  description: "Track your job applications, interview dates, and follow-ups.",
};

export default function ApplicationsPlaceholderPage() {
  return (
    <WorkspacePlaceholder
      eyebrow="Application Tracker"
      title="Keep every application organized"
      description="Track roles from Saved to Applied, Interview, and Offer with interview reminders, notes, and a full activity log."
      phaseLabel="Coming in Phase 3"
      icon={<KanbanBoard className="h-6 w-6" strokeWidth={1.9} />}
      highlights={[
        "Status pipeline for Saved, Applied, Interview, Offer, and Rejected.",
        "Interview date scheduling and follow-up reminders synced to your Dashboard.",
        "Fast search, status filters, and per-application notes.",
      ]}
      primaryAction={{ href: "/app/profile", label: "Prepare your profile" }}
    />
  );
}
