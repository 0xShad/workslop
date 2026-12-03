import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FeedbackWorkspace } from "@/components/feedback/feedback-workspace";
import type { FeedbackSubmissionRecord } from "@/lib/feedback/schemas";

export const metadata: Metadata = {
  title: "Send feedback · workslop",
};

export default async function FeedbackPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data } = await supabase
    .from("feedback_submissions")
    .select(
      "id, user_id, category, title, message, page_path, attachment_path, created_at"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(12);

  return (
    <FeedbackWorkspace
      initialSubmissions={(data ?? []) as FeedbackSubmissionRecord[]}
      userEmail={user.email ?? ""}
    />
  );
}
