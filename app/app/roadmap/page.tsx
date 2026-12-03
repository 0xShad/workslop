import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { RoadmapStepFlow } from "@/components/roadmap/roadmap-step-flow";

export const metadata: Metadata = {
  title: "Roadmap · workslop",
};

export default async function RoadmapPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return <RoadmapStepFlow />;
}
