export interface HeatmapCell {
  dateKey: string;
  label: string;
  count: number;
  intensity: 0 | 1 | 2 | 3;
}

export interface FourWeekHeatmap {
  cells: HeatmapCell[];
  totalInWindow: number;
  activeDays: number;
}

/**
 * Deterministically formats a user UUID into a clean Member ID (e.g. WKS-000964).
 */
export function formatMemberId(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i += 1) {
    hash = (hash * 31 + userId.charCodeAt(i)) % 1_000_000;
  }
  const padded = String(Math.abs(hash)).padStart(6, "0");
  return `WKS-${padded}`;
}

function toUtcDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Builds a 28-day (4 weeks × 7 days) activity grid ending on `nowMs`.
 */
export function buildFourWeekHeatmap(
  timestamps: readonly string[],
  nowMs: number = Date.now()
): FourWeekHeatmap {
  const countsByDay = new Map<string, number>();

  for (const raw of timestamps) {
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) continue;
    const key = toUtcDateKey(parsed);
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
  }

  const endDate = new Date(nowMs);
  endDate.setUTCHours(0, 0, 0, 0);

  const cells: HeatmapCell[] = [];
  let totalInWindow = 0;
  let activeDays = 0;

  for (let offset = 27; offset >= 0; offset -= 1) {
    const day = new Date(endDate.getTime() - offset * 24 * 60 * 60 * 1000);
    const dateKey = toUtcDateKey(day);
    const count = countsByDay.get(dateKey) ?? 0;

    if (count > 0) {
      totalInWindow += count;
      activeDays += 1;
    }

    const intensity: 0 | 1 | 2 | 3 =
      count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : 3;

    const label = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(day);

    cells.push({ dateKey, label, count, intensity });
  }

  return { cells, totalInWindow, activeDays };
}

export function resolveSkillLevel(
  skill: string,
  skillLevels?: Record<string, number> | null
): number {
  const raw = skillLevels?.[skill] ?? skillLevels?.[skill.toLowerCase()];
  if (typeof raw !== "number" || Number.isNaN(raw)) {
    return 70;
  }
  const rounded = Math.round(raw / 10) * 10;
  return Math.min(100, Math.max(10, rounded));
}
