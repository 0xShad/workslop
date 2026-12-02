import Link from "next/link";
import {
  formatCareerStageLabel,
  getUserInitials,
} from "@/lib/dashboard/readiness";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";

export function SidebarUserBadgeSkeleton() {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-2.5">
      <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-[var(--surface-stone)]" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="h-3.5 w-24 animate-pulse rounded-full bg-[var(--surface-stone)]" />
        <div className="h-2.5 w-32 animate-pulse rounded-full bg-[var(--surface-stone)]" />
      </div>
    </div>
  );
}

export async function SidebarUserBadge() {
  const data = await getAuthenticatedProfileData();
  if (!data) {
    return null;
  }

  const { user, profile } = data;
  const displayName =
    profile.full_name.trim() ||
    user.fullNameMeta.trim() ||
    user.email?.split("@")[0] ||
    "Student";
  const initials = getUserInitials(displayName, user.email);
  const subtitle = user.email ?? formatCareerStageLabel(profile.career_stage);

  return (
    <Link
      href="/app/profile"
      className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-2.5 transition-colors hover:border-[var(--border-strong)]"
    >
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent-ink)]">
        {initials}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
          {displayName}
        </p>
        <p className="truncate text-[11px] text-[var(--ink-muted)]">
          {subtitle}
        </p>
      </div>
    </Link>
  );
}
