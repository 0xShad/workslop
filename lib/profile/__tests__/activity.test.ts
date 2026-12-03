import { describe, expect, it } from "vitest";
import {
  buildFourWeekHeatmap,
  formatMemberId,
  resolveSkillLevel,
} from "@/lib/profile/activity";

describe("profile activity helpers", () => {
  it("generates a deterministic WKS-XXXXXX member id", () => {
    const idA = formatMemberId("11111111-2222-3333-4444-555555555555");
    const idB = formatMemberId("11111111-2222-3333-4444-555555555555");
    expect(idA).toBe(idB);
    expect(idA).toMatch(/^WKS-\d{6}$/);
  });

  it("builds a 28-day heatmap with accurate counts and intensity tiers", () => {
    const now = Date.UTC(2026, 11, 3, 12, 0, 0);
    const timestamps = [
      new Date(Date.UTC(2026, 11, 3, 8, 0, 0)).toISOString(),
      new Date(Date.UTC(2026, 11, 3, 9, 0, 0)).toISOString(),
      new Date(Date.UTC(2026, 11, 3, 10, 0, 0)).toISOString(),
      new Date(Date.UTC(2026, 11, 1, 10, 0, 0)).toISOString(),
      new Date(Date.UTC(2026, 11, 1, 11, 0, 0)).toISOString(),
      new Date(Date.UTC(2026, 10, 20, 11, 0, 0)).toISOString(),
      // Outside 28-day window
      new Date(Date.UTC(2026, 9, 1, 10, 0, 0)).toISOString(),
    ];

    const heatmap = buildFourWeekHeatmap(timestamps, now);
    expect(heatmap.cells).toHaveLength(28);
    expect(heatmap.totalInWindow).toBe(6);
    expect(heatmap.activeDays).toBe(3);

    const todayCell = heatmap.cells[27];
    expect(todayCell?.count).toBe(3);
    expect(todayCell?.intensity).toBe(3);
  });

  it("resolves and clamps skill proficiency levels cleanly", () => {
    expect(resolveSkillLevel("React", {})).toBe(70);
    expect(resolveSkillLevel("Figma", { Figma: 80 })).toBe(80);
    expect(resolveSkillLevel("SQL", { SQL: 150 })).toBe(100);
    expect(resolveSkillLevel("CSS", { CSS: 2 })).toBe(10);
  });
});
