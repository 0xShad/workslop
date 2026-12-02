import { createClient } from "@/lib/supabase/server";
import {
  getUpcomingReminders,
  summarizeApplications,
  type ApplicationActivityRecord,
  type ApplicationRecord,
  type UpcomingReminderItem,
} from "@/lib/applications/schemas";
import {
  summarizeApplicationStats,
  type ApplicationStatsSummary,
} from "@/lib/dashboard/readiness";

const APPLICATION_COLUMNS =
  "id, user_id, job_id, company, role_title, location, work_type, job_url, salary_range, status, applied_at, next_reminder_at, notes, created_at, updated_at";

const ACTIVITY_COLUMNS =
  "id, application_id, user_id, type, note, created_at";

export interface ApplicationsPageData {
  userId: string;
  applications: ApplicationRecord[];
  activitiesByApplicationId: Record<string, ApplicationActivityRecord[]>;
  loadError: string | null;
}

export async function getAuthenticatedApplicationsData(): Promise<ApplicationsPageData | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [applicationsResult, activitiesResult] = await Promise.all([
    supabase
      .from("applications")
      .select(APPLICATION_COLUMNS)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("application_activities")
      .select(ACTIVITY_COLUMNS)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  if (applicationsResult.error) {
    return {
      userId: user.id,
      applications: [],
      activitiesByApplicationId: {},
      loadError:
        "We couldn't load your applications right now. Please refresh or try again shortly.",
    };
  }

  const applications = (applicationsResult.data ?? []) as ApplicationRecord[];
  const activities = (activitiesResult.data ??
    []) as ApplicationActivityRecord[];

  const activitiesByApplicationId: Record<string, ApplicationActivityRecord[]> =
    {};

  for (const activity of activities) {
    const existing = activitiesByApplicationId[activity.application_id];
    if (existing) {
      existing.push(activity);
    } else {
      activitiesByApplicationId[activity.application_id] = [activity];
    }
  }

  return {
    userId: user.id,
    applications,
    activitiesByApplicationId,
    loadError: activitiesResult.error
      ? "Applications loaded, but activity history could not be fetched."
      : null,
  };
}

export async function getDashboardApplicationsSummary(userId: string): Promise<{
  stats: ApplicationStatsSummary;
  upcomingReminders: UpcomingReminderItem[];
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("applications")
    .select("id, company, role_title, status, next_reminder_at")
    .eq("user_id", userId);

  if (error || !data) {
    return {
      stats: summarizeApplicationStats(),
      upcomingReminders: [],
    };
  }

  const rows = data as Array<
    Pick<
      ApplicationRecord,
      "id" | "company" | "role_title" | "status" | "next_reminder_at"
    >
  >;

  const summary = summarizeApplications(rows);
  const stats = summarizeApplicationStats({
    saved: summary.saved,
    applied: summary.applied,
    interview: summary.interview,
    offer: summary.offer,
  });

  const upcomingReminders = getUpcomingReminders(rows, { limit: 4 });

  return {
    stats,
    upcomingReminders,
  };
}
