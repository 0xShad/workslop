import { describe, expect, it } from "vitest";
import { buildDailyGoals, getManilaDateKey } from "@/lib/dashboard/daily-goals";

describe("dynamic daily goals", () => {
  it("formats YYYY-MM-DD in Asia/Manila timezone", () => {
    expect(getManilaDateKey(new Date("2026-12-06T16:30:00.000Z"))).toBe(
      "2026-12-07"
    );
  });

  it("returns consistent goals for the same user and day, and rotates across days", () => {
    const baseCtx = {
      userId: "user-abc",
      savedJobsCount: 1,
      resumesCount: 1,
      tailoredSessionsCount: 0,
      profileSkillsCount: 8,
      sentThisWeek: 0,
      hasUpcomingReminder: false,
    };

    const day1a = buildDailyGoals({ ...baseCtx, dateKey: "2026-12-07" });
    const day1b = buildDailyGoals({ ...baseCtx, dateKey: "2026-12-07" });
    const day2 = buildDailyGoals({ ...baseCtx, dateKey: "2026-12-08" });

    expect(day1a).toHaveLength(3);
    expect(day1a.map((g) => g.id)).toEqual(day1b.map((g) => g.id));
    expect(day1a.map((g) => g.id)).not.toEqual(day2.map((g) => g.id));
  });

  it("prioritizes context-aware gaps when resume or skills are missing", () => {
    const goals = buildDailyGoals({
      userId: "user-new",
      dateKey: "2026-12-07",
      savedJobsCount: 0,
      resumesCount: 0,
      tailoredSessionsCount: 0,
      profileSkillsCount: 2,
      sentThisWeek: 0,
      hasUpcomingReminder: true,
    });

    expect(goals.map((g) => g.id)).toEqual([
      "create-first-resume",
      "add-profile-skills",
      "prep-upcoming-reminder",
    ]);
  });
});
