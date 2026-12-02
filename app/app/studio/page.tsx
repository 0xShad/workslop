import type { Metadata } from "next";
import { Spark } from "iconoir-react";
import { WorkspacePlaceholder } from "@/components/app-shell/workspace-placeholder";

export const metadata: Metadata = {
  title: "AI Studio · workslop",
  description: "Tailor your resume truthfully to specific job descriptions with AI.",
};

export default function StudioPlaceholderPage() {
  return (
    <WorkspacePlaceholder
      eyebrow="AI Resume Studio"
      title="Tailor your resume truthfully for every role"
      description="Analyze any job description against your real profile, spot missing keywords, and review side-by-side improvements before applying."
      phaseLabel="Coming in Phase 6"
      icon={<Spark className="h-6 w-6" strokeWidth={1.9} />}
      highlights={[
        "Grounded strictly in your real experience — never fabricates skills or roles.",
        "Side-by-side diff view with explicit approval before changing your resume.",
        "Highlights keyword alignment and phrasing suggestions for specific JDs.",
      ]}
      primaryAction={{ href: "/app/profile", label: "Strengthen your profile" }}
    />
  );
}
