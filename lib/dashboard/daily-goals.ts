export interface DailyGoalItem {
  id: string;
  label: string;
  href: string;
  autoCompleted: boolean;
}

export interface DailyGoalsContext {
  userId: string;
  dateKey: string;
  savedJobsCount: number;
  resumesCount: number;
  tailoredSessionsCount: number;
  profileSkillsCount: number;
  sentThisWeek: number;
  hasUpcomingReminder: boolean;
}

/** Returns YYYY-MM-DD in Asia/Manila (PHT, UTC+8). */
export function getManilaDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Deterministic FNV-1a 32-bit hash for daily user+date seeding. */
function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function deterministicShuffle<T>(items: readonly T[], seed: string): T[] {
  const arr = [...items];
  let state = hashSeed(seed) || 1;

  for (let i = arr.length - 1; i > 0; i -= 1) {
    // xorshift32
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const j = (state >>> 0) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr;
}

export function buildDailyGoals(
  ctx: DailyGoalsContext,
  count = 3
): DailyGoalItem[] {
  const selected: DailyGoalItem[] = [];
  const seen = new Set<string>();

  const pushGoal = (goal: DailyGoalItem) => {
    if (seen.has(goal.id) || selected.length >= count) return;
    seen.add(goal.id);
    selected.push(goal);
  };

  // 1. Context-aware high-impact goals based on real account state
  if (ctx.resumesCount === 0) {
    pushGoal({
      id: "create-first-resume",
      label: "Build or import your first resume",
      href: "/app/resumes",
      autoCompleted: false,
    });
  }

  if (ctx.profileSkillsCount < 5) {
    pushGoal({
      id: "add-profile-skills",
      label: "Add at least 5 skills to sharpen job match scores",
      href: "/app/settings",
      autoCompleted: false,
    });
  }

  if (ctx.hasUpcomingReminder) {
    pushGoal({
      id: "prep-upcoming-reminder",
      label: "Prep for your upcoming application reminder",
      href: "/app/applications",
      autoCompleted: false,
    });
  }

  // 2. Rotating daily micro-goals seeded by (userId + YYYY-MM-DD PHT)
  const rotatingPool: DailyGoalItem[] = [
    {
      id: "save-roles",
      label: "Save 2 roles that feel right for you",
      href: "/app/jobs",
      autoCompleted: ctx.savedJobsCount >= 2,
    },
    {
      id: "tailor-resume",
      label: "Tailor your resume for one target role in AI Studio",
      href: "/app/studio",
      autoCompleted: ctx.tailoredSessionsCount >= 1,
    },
    {
      id: "log-application",
      label: "Log 1 new application or update a status",
      href: "/app/applications",
      autoCompleted: ctx.sentThisWeek >= 1,
    },
    {
      id: "explore-remote-roles",
      label: "Explore remote & hybrid PH internships or fresh-grad roles",
      href: "/app/jobs?workMode=remote",
      autoCompleted: false,
    },
    {
      id: "scan-newest-jobs",
      label: "Scan today's newly refreshed PH job listings",
      href: "/app/jobs?sort=newest",
      autoCompleted: false,
    },
    {
      id: "review-saved-roles",
      label: "Review your saved roles and pick 1 to apply for",
      href: "/app/jobs?saved=1",
      autoCompleted: false,
    },
    {
      id: "rate-skill-levels",
      label: "Rate your skill proficiency levels on your profile",
      href: "/app/profile",
      autoCompleted: false,
    },
    {
      id: "polish-resume-summary",
      label: "Refine a resume bullet with concrete project impact",
      href: "/app/resumes",
      autoCompleted: false,
    },
    {
      id: "add-experience-entry",
      label: "Add a project, internship, or org entry to your profile",
      href: "/app/settings",
      autoCompleted: false,
    },
    {
      id: "spot-skill-gaps",
      label: "Paste a job description in AI Studio to spot skill gaps",
      href: "/app/studio",
      autoCompleted: false,
    },
    {
      id: "followup-applications",
      label: "Check older applications and set a follow-up reminder",
      href: "/app/applications",
      autoCompleted: false,
    },
    {
      id: "preview-career-pass",
      label: "Preview your 3D Career Pass and verify profile details",
      href: "/app/profile",
      autoCompleted: false,
    },
  ];

  const shuffled = deterministicShuffle(
    rotatingPool,
    `${ctx.userId}:${ctx.dateKey}`
  );

  for (const goal of shuffled) {
    pushGoal(goal);
  }

  return selected;
}
