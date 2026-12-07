import { describe, expect, it } from "vitest";
import { isAdminUser } from "@/lib/admin/auth";
import {
  getManilaDayOfMonth,
  getManilaMonthStamp,
  resolveScheduledBackupType,
  WORKSLOP_BACKUP_TABLES,
} from "@/lib/admin/backups";
import { sanitizeRedirectPath } from "@/lib/auth/schemas";

describe("admin auth & database backup schedule", () => {
  it("authorizes admins strictly from app_metadata.role === 'admin'", () => {
    expect(isAdminUser({ app_metadata: { role: "admin" } })).toBe(true);
    expect(isAdminUser({ app_metadata: { role: "user" } })).toBe(false);
    expect(isAdminUser({ app_metadata: {} })).toBe(false);
    expect(isAdminUser(null)).toBe(false);
  });

  it("schedules full backups on Day 1 PHT and differential on Days 2–31 PHT", () => {
    // 2026-11-30T18:00:00Z is 2026-12-01 02:00:00 PHT (Day 1 -> full)
    const dec1Pht = new Date("2026-11-30T18:00:00.000Z");
    expect(getManilaMonthStamp(dec1Pht)).toBe("2026-12");
    expect(getManilaDayOfMonth(dec1Pht)).toBe(1);
    expect(resolveScheduledBackupType(dec1Pht)).toBe("full");

    // 2026-12-01T18:00:00Z is 2026-12-02 02:00:00 PHT (Day 2 -> differential)
    const dec2Pht = new Date("2026-12-01T18:00:00.000Z");
    expect(getManilaMonthStamp(dec2Pht)).toBe("2026-12");
    expect(getManilaDayOfMonth(dec2Pht)).toBe(2);
    expect(resolveScheduledBackupType(dec2Pht)).toBe("differential");

    // 2026-12-30T18:00:00Z is 2026-12-31 02:00:00 PHT (Day 31 -> differential)
    const dec31Pht = new Date("2026-12-30T18:00:00.000Z");
    expect(getManilaDayOfMonth(dec31Pht)).toBe(31);
    expect(resolveScheduledBackupType(dec31Pht)).toBe("differential");
  });

  it("includes all 11 core workslop tables in backup specification", () => {
    expect(WORKSLOP_BACKUP_TABLES).toHaveLength(11);
    const names = WORKSLOP_BACKUP_TABLES.map((t) => t.name);
    expect(names).toContain("profiles");
    expect(names).toContain("applications");
    expect(names).toContain("resumes");
    expect(names).toContain("job_listings");
  });

  it("permits safe /admin redirects and blocks open redirects", () => {
    expect(sanitizeRedirectPath("/admin")).toBe("/admin");
    expect(sanitizeRedirectPath("/admin/backups")).toBe("/admin/backups");
    expect(sanitizeRedirectPath("/app/jobs")).toBe("/app/jobs");
    expect(sanitizeRedirectPath("//evil.com/admin")).toBe("/app");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/app");
  });
});
