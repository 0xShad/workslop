import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminUser } from "@/lib/admin/auth";

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string;
  careerStage: string | null;
  university: string;
  onboardingCompleted: boolean;
  isAdmin: boolean;
  isSuspended: boolean;
  bannedUntil: string | null;
  applicationsCount: number;
  resumesCount: number;
  createdAt: string;
  lastSignInAt: string | null;
  provider: string;
}

export interface AdminOverviewStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  onboardedUsers: number;
  totalApplications: number;
  totalResumes: number;
  activeJobsCount: number;
  totalBackups: number;
  latestFullBackupAt: string | null;
  latestDiffBackupAt: string | null;
  totalFeedback: number;
  bugReportsCount: number;
}

export async function getAdminUsersList(): Promise<AdminUserRow[]> {
  const supabase = createAdminClient();

  const [authListResult, profilesResult, appsResult, resumesResult] =
    await Promise.all([
      supabase.auth.admin.listUsers({ perPage: 200 }),
      supabase
        .from("profiles")
        .select(
          "id, full_name, avatar_url, career_stage, university, onboarding_completed"
        ),
      supabase.from("applications").select("user_id"),
      supabase.from("resumes").select("user_id"),
    ]);

  const users = authListResult.data?.users ?? [];
  const profileMap = new Map<
    string,
    {
      full_name: string;
      avatar_url: string;
      career_stage: string | null;
      university: string;
      onboarding_completed: boolean;
    }
  >();

  for (const row of (profilesResult.data ?? []) as Array<{
    id: string;
    full_name: string | null;
    avatar_url: string | null;
    career_stage: string | null;
    university: string | null;
    onboarding_completed: boolean | null;
  }>) {
    profileMap.set(row.id, {
      full_name: row.full_name ?? "",
      avatar_url: row.avatar_url ?? "",
      career_stage: row.career_stage ?? null,
      university: row.university ?? "",
      onboarding_completed: Boolean(row.onboarding_completed),
    });
  }

  const appCounts = new Map<string, number>();
  for (const row of (appsResult.data ?? []) as Array<{ user_id: string }>) {
    appCounts.set(row.user_id, (appCounts.get(row.user_id) ?? 0) + 1);
  }

  const resumeCounts = new Map<string, number>();
  for (const row of (resumesResult.data ?? []) as Array<{ user_id: string }>) {
    resumeCounts.set(row.user_id, (resumeCounts.get(row.user_id) ?? 0) + 1);
  }

  const nowMs = Date.now();

  return users
    .map((u) => {
      const prof = profileMap.get(u.id);
      const bannedUntil =
        typeof (u as { banned_until?: string | null }).banned_until === "string"
          ? (u as { banned_until?: string | null }).banned_until ?? null
          : null;
      const isSuspended = Boolean(
        bannedUntil && new Date(bannedUntil).getTime() > nowMs
      );
      const provider =
        (typeof u.app_metadata?.provider === "string" &&
          u.app_metadata.provider) ||
        "email";

      const fallbackName =
        (typeof u.user_metadata?.full_name === "string" &&
          u.user_metadata.full_name.trim()) ||
        (typeof u.user_metadata?.name === "string" &&
          u.user_metadata.name.trim()) ||
        u.email?.split("@")[0] ||
        "User";

      return {
        id: u.id,
        email: u.email ?? "",
        fullName: prof?.full_name?.trim() || fallbackName,
        avatarUrl: prof?.avatar_url ?? "",
        careerStage: prof?.career_stage ?? null,
        university: prof?.university ?? "",
        onboardingCompleted: prof?.onboarding_completed ?? false,
        isAdmin: isAdminUser(u),
        isSuspended,
        bannedUntil,
        applicationsCount: appCounts.get(u.id) ?? 0,
        resumesCount: resumeCounts.get(u.id) ?? 0,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
        provider,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const supabase = createAdminClient();

  const [
    users,
    jobsResult,
    appsResult,
    resumesResult,
    backupsResult,
    feedbackResult,
  ] = await Promise.all([
    getAdminUsersList(),
    supabase
      .from("job_listings")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("applications")
      .select("id", { count: "exact", head: true }),
    supabase.from("resumes").select("id", { count: "exact", head: true }),
    supabase
      .from("db_backups")
      .select("backup_type, status, created_at")
      .eq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("feedback_submissions").select("category"),
  ]);

  const nonAdminUsers = users.filter((u) => !u.isAdmin);
  const suspendedUsers = nonAdminUsers.filter((u) => u.isSuspended).length;
  const onboardedUsers = nonAdminUsers.filter(
    (u) => u.onboardingCompleted
  ).length;

  const backups = (backupsResult.data ?? []) as Array<{
    backup_type: "full" | "differential";
    status: string;
    created_at: string;
  }>;

  const latestFull = backups.find((b) => b.backup_type === "full") ?? null;
  const latestDiff =
    backups.find((b) => b.backup_type === "differential") ?? null;

  const feedbackRows = (feedbackResult.data ?? []) as Array<{
    category: string;
  }>;
  const bugReportsCount = feedbackRows.filter(
    (f) => f.category === "bug"
  ).length;

  return {
    totalUsers: nonAdminUsers.length,
    activeUsers: nonAdminUsers.length - suspendedUsers,
    suspendedUsers,
    onboardedUsers,
    totalApplications: appsResult.count ?? 0,
    totalResumes: resumesResult.count ?? 0,
    activeJobsCount: jobsResult.count ?? 0,
    totalBackups: backups.length,
    latestFullBackupAt: latestFull?.created_at ?? null,
    latestDiffBackupAt: latestDiff?.created_at ?? null,
    totalFeedback: feedbackRows.length,
    bugReportsCount,
  };
}
