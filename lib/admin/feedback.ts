import { createAdminClient } from "@/lib/supabase/admin";
import type { FeedbackCategory } from "@/lib/feedback/schemas";

export interface AdminFeedbackRow {
  id: string;
  userId: string;
  userEmail: string;
  userFullName: string;
  userAvatarUrl: string;
  category: FeedbackCategory;
  title: string;
  message: string;
  pagePath: string;
  attachmentPath: string | null;
  attachmentSignedUrl: string | null;
  createdAt: string;
}

export type FeedbackCategoryFilter = "all" | FeedbackCategory;

export function filterAdminFeedback(
  items: ReadonlyArray<AdminFeedbackRow>,
  options: { query: string; category: FeedbackCategoryFilter }
): AdminFeedbackRow[] {
  const q = options.query.trim().toLowerCase();
  return items.filter((item) => {
    if (options.category !== "all" && item.category !== options.category) {
      return false;
    }
    if (!q) return true;
    return `${item.title} ${item.message} ${item.userFullName} ${item.userEmail} ${item.pagePath} ${item.category}`
      .toLowerCase()
      .includes(q);
  });
}

export async function getAdminFeedbackList(): Promise<AdminFeedbackRow[]> {
  const supabase = createAdminClient();

  const [feedbackResult, authListResult, profilesResult] = await Promise.all([
    supabase
      .from("feedback_submissions")
      .select(
        "id, user_id, category, title, message, page_path, attachment_path, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.auth.admin.listUsers({ perPage: 200 }),
    supabase.from("profiles").select("id, full_name, avatar_url"),
  ]);

  const rawRows = (feedbackResult.data ?? []) as Array<{
    id: string;
    user_id: string;
    category: FeedbackCategory;
    title: string;
    message: string;
    page_path: string;
    attachment_path: string | null;
    created_at: string;
  }>;

  const userMap = new Map<
    string,
    { email: string; fallbackName: string }
  >();
  for (const u of authListResult.data?.users ?? []) {
    const fallbackName =
      (typeof u.user_metadata?.full_name === "string" &&
        u.user_metadata.full_name.trim()) ||
      (typeof u.user_metadata?.name === "string" &&
        u.user_metadata.name.trim()) ||
      u.email?.split("@")[0] ||
      "User";
    userMap.set(u.id, {
      email: u.email ?? "",
      fallbackName,
    });
  }

  const profileMap = new Map<
    string,
    { full_name: string; avatar_url: string }
  >();
  for (const p of (profilesResult.data ?? []) as Array<{
    id: string;
    full_name: string | null;
    avatar_url: string | null;
  }>) {
    profileMap.set(p.id, {
      full_name: p.full_name ?? "",
      avatar_url: p.avatar_url ?? "",
    });
  }

  const signedUrlMap = new Map<string, string>();
  const pathsToSign = rawRows
    .map((r) => r.attachment_path)
    .filter((p): p is string => Boolean(p));

  if (pathsToSign.length > 0) {
    const { data: signedList } = await supabase.storage
      .from("feedback-attachments")
      .createSignedUrls(pathsToSign, 3600);

    if (signedList) {
      for (const entry of signedList) {
        if (entry.path && entry.signedUrl) {
          signedUrlMap.set(entry.path, entry.signedUrl);
        }
      }
    }
  }

  return rawRows.map((row) => {
    const authUser = userMap.get(row.user_id);
    const prof = profileMap.get(row.user_id);

    return {
      id: row.id,
      userId: row.user_id,
      userEmail: authUser?.email ?? "Unknown email",
      userFullName:
        prof?.full_name?.trim() || authUser?.fallbackName || "Student",
      userAvatarUrl: prof?.avatar_url ?? "",
      category: row.category,
      title: row.title,
      message: row.message,
      pagePath: row.page_path ?? "",
      attachmentPath: row.attachment_path ?? null,
      attachmentSignedUrl: row.attachment_path
        ? (signedUrlMap.get(row.attachment_path) ?? null)
        : null,
      createdAt: row.created_at,
    };
  });
}
