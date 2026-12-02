import type { Metadata } from "next";
import { Page } from "iconoir-react";
import { WorkspacePlaceholder } from "@/components/app-shell/workspace-placeholder";

export const metadata: Metadata = {
  title: "Resumes · workslop",
  description: "Build structured, ATS-friendly resumes from your verified profile.",
};

export default function ResumesPlaceholderPage() {
  return (
    <WorkspacePlaceholder
      eyebrow="Resume Builder"
      title="Craft clean, truthful resumes"
      description="Turn your real education, skills, projects, and internships into crisp, ATS-friendly resumes with instant PDF export."
      phaseLabel="Coming in Phase 4"
      icon={<Page className="h-6 w-6" strokeWidth={1.9} />}
      highlights={[
        "Bound directly to your verified Student Profile — zero copy-paste chaos.",
        "Live visual preview with clean typography designed for fresh grads.",
        "One-click PDF export and version snapshots for different roles.",
      ]}
      primaryAction={{ href: "/app/profile", label: "Add projects & skills" }}
    />
  );
}
