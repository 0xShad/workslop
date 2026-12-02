import type { Metadata } from "next";
import { Suitcase } from "iconoir-react";
import { WorkspacePlaceholder } from "@/components/app-shell/workspace-placeholder";

export const metadata: Metadata = {
  title: "Jobs · workslop",
  description: "Discover internships and entry-level roles matched to your profile.",
};

export default function JobsPlaceholderPage() {
  return (
    <WorkspacePlaceholder
      eyebrow="Job Discovery"
      title="Internships & entry-level roles matched to you"
      description="Explore curated PH and global early-career opportunities with transparent skill match scores and one-click save to your tracker."
      phaseLabel="Coming in Phase 5"
      icon={<Suitcase className="h-6 w-6" strokeWidth={1.9} />}
      highlights={[
        "Transparent match scores based on your real skills and target roles.",
        "Built for students, interns, and fresh graduates starting in the Philippines.",
        "Save any interesting opportunity straight into your Application Tracker.",
      ]}
      primaryAction={{ href: "/app/profile", label: "Set your target roles" }}
    />
  );
}
