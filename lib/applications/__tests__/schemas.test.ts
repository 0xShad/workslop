import { describe, expect, it } from "vitest";
import {
  addApplicationActivitySchema,
  createApplicationSchema,
  filterApplications,
  formatStatusTransitionNote,
  getUpcomingReminders,
  isSafeJobUrl,
  shouldAutoSetAppliedAt,
  summarizeApplications,
  updateApplicationStatusSchema,
  type ApplicationRecord,
} from "../schemas";

function makeApp(
  overrides: Partial<ApplicationRecord> = {}
): ApplicationRecord {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    user_id: "22222222-2222-4222-8222-222222222222",
    job_id: null,
    company: "GCash",
    role_title: "Software Engineering Intern",
    location: "BGC, Taguig",
    work_type: "hybrid",
    job_url: "https://careers.gcash.com/jobs/123",
    salary_range: "PHP 25,000",
    status: "saved",
    applied_at: null,
    next_reminder_at: null,
    notes: "Prepare React and SQL questions.",
    created_at: "2026-06-01T08:00:00.000Z",
    updated_at: "2026-06-01T08:00:00.000Z",
    ...overrides,
  };
}

describe("isSafeJobUrl & createApplicationSchema", () => {
  it("accepts empty, http, and https URLs", () => {
    expect(isSafeJobUrl("")).toBe(true);
    expect(isSafeJobUrl("   ")).toBe(true);
    expect(isSafeJobUrl("https://www.canva.com/careers/jobs/1")).toBe(true);
    expect(isSafeJobUrl("http://jobs.example.ph/intern")).toBe(true);
  });

  it("rejects unsafe protocols and malformed URLs", () => {
    expect(isSafeJobUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeJobUrl("JAVASCRIPT:void(0)")).toBe(false);
    expect(isSafeJobUrl("data:text/html,<script>alert(1)</script>")).toBe(
      false
    );
    expect(isSafeJobUrl("vbscript:msgbox(1)")).toBe(false);
    expect(isSafeJobUrl("file:///etc/passwd")).toBe(false);
    expect(isSafeJobUrl("not-a-valid-url")).toBe(false);
  });

  it("validates a valid manual application and normalizes fields", () => {
    const result = createApplicationSchema.safeParse({
      company: "  Maya Philippines  ",
      roleTitle: "  Frontend Developer Intern ",
      location: "Mandaluyong",
      workType: "hybrid",
      jobUrl: "https://maya.ph/careers/fe-intern",
      salaryRange: "PHP 30,000",
      status: "applied",
      appliedAt: "2026-06-10",
      nextReminderAt: "2026-06-15T09:30:00.000Z",
      notes: "Submitted via campus portal.",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.company).toBe("Maya Philippines");
      expect(result.data.roleTitle).toBe("Frontend Developer Intern");
      expect(result.data.status).toBe("applied");
      expect(result.data.appliedAt).toBe("2026-06-10T12:00:00.000Z");
      expect(result.data.nextReminderAt).toBe("2026-06-15T09:30:00.000Z");
    }
  });

  it("rejects missing required fields and javascript: URLs", () => {
    const missingResult = createApplicationSchema.safeParse({
      company: "   ",
      roleTitle: "",
    });
    expect(missingResult.success).toBe(false);

    const xssUrlResult = createApplicationSchema.safeParse({
      company: "Acme Corp",
      roleTitle: "QA Intern",
      jobUrl: "javascript:alert('xss')",
    });
    expect(xssUrlResult.success).toBe(false);
    if (!xssUrlResult.success) {
      expect(xssUrlResult.error.issues[0]?.path).toEqual(["jobUrl"]);
    }
  });

  it("rejects invalid dates for appliedAt or nextReminderAt", () => {
    const result = createApplicationSchema.safeParse({
      company: "Canva",
      roleTitle: "Backend Intern",
      nextReminderAt: "not-a-date",
    });
    expect(result.success).toBe(false);
  });
});

describe("status & activity schemas and transition helpers", () => {
  it("validates status update payloads", () => {
    const valid = updateApplicationStatusSchema.safeParse({
      id: "11111111-1111-4111-8111-111111111111",
      status: "interview",
    });
    expect(valid.success).toBe(true);

    const invalidStatus = updateApplicationStatusSchema.safeParse({
      id: "11111111-1111-4111-8111-111111111111",
      status: "hired",
    });
    expect(invalidStatus.success).toBe(false);
  });

  it("validates manual activity notes", () => {
    const valid = addApplicationActivitySchema.safeParse({
      applicationId: "11111111-1111-4111-8111-111111111111",
      type: "interview",
      note: "Completed technical screen with lead engineer.",
    });
    expect(valid.success).toBe(true);

    const emptyNote = addApplicationActivitySchema.safeParse({
      applicationId: "11111111-1111-4111-8111-111111111111",
      type: "note",
      note: "   ",
    });
    expect(emptyNote.success).toBe(false);
  });

  it("formats status transition notes cleanly", () => {
    expect(formatStatusTransitionNote("saved", "applied")).toBe(
      "Moved from Saved to Applied"
    );
    expect(formatStatusTransitionNote("applied", "interview")).toBe(
      "Moved from Applied to Interview"
    );
    expect(formatStatusTransitionNote("interview", "offer")).toBe(
      "Moved from Interview to Offer"
    );
  });

  it("auto-sets applied_at only when entering applied/interview/offer with no prior date", () => {
    expect(shouldAutoSetAppliedAt("saved", null)).toBe(false);
    expect(shouldAutoSetAppliedAt("rejected", null)).toBe(false);
    expect(shouldAutoSetAppliedAt("withdrawn", null)).toBe(false);
    expect(shouldAutoSetAppliedAt("applied", null)).toBe(true);
    expect(shouldAutoSetAppliedAt("interview", null)).toBe(true);
    expect(shouldAutoSetAppliedAt("offer", null)).toBe(true);
    expect(shouldAutoSetAppliedAt("applied", "2026-06-01T00:00:00.000Z")).toBe(
      false
    );
  });
});

describe("summarizeApplications & filterApplications", () => {
  const sampleApps = [
    makeApp({ id: "a1", company: "GCash", role_title: "Frontend Intern", status: "saved", location: "Taguig" }),
    makeApp({ id: "a2", company: "Maya", role_title: "Backend Intern", status: "applied", location: "Mandaluyong" }),
    makeApp({ id: "a3", company: "Canva", role_title: "Product Design Intern", status: "interview", location: "Makati" }),
    makeApp({ id: "a4", company: "Thinking Machines", role_title: "Data Analyst", status: "offer", location: "Remote" }),
    makeApp({ id: "a5", company: "Shopee", role_title: "QA Engineer", status: "rejected", notes: "Reapply next semester" }),
    makeApp({ id: "a6", company: "Grab", role_title: "Mobile Intern", status: "withdrawn" }),
  ];

  it("summarizes counts across all stages including closed and total", () => {
    expect(summarizeApplications(sampleApps)).toEqual({
      saved: 1,
      applied: 1,
      interview: 1,
      offer: 1,
      rejected: 1,
      withdrawn: 1,
      closed: 2,
      total: 6,
    });
  });

  it("filters by stage and case-insensitive search query", () => {
    expect(filterApplications(sampleApps, { status: "interview" })).toHaveLength(
      1
    );
    expect(
      filterApplications(sampleApps, { query: "canva" }).map((a) => a.id)
    ).toEqual(["a3"]);
    expect(
      filterApplications(sampleApps, { query: "reapply" }).map((a) => a.id)
    ).toEqual(["a5"]);
    expect(
      filterApplications(sampleApps, { status: "applied", query: "intern" }).map(
        (a) => a.id
      )
    ).toEqual(["a2"]);
  });
});

describe("getUpcomingReminders", () => {
  it("sorts reminders ascending, flags overdue items, excludes closed apps, and respects limit", () => {
    const now = new Date("2026-06-15T12:00:00.000Z");

    const apps = [
      makeApp({
        id: "later",
        company: "Canva",
        role_title: "Design Intern",
        status: "interview",
        next_reminder_at: "2026-06-20T09:00:00.000Z",
      }),
      makeApp({
        id: "overdue",
        company: "GCash",
        role_title: "Frontend Intern",
        status: "applied",
        next_reminder_at: "2026-06-14T10:00:00.000Z",
      }),
      makeApp({
        id: "soon",
        company: "Maya",
        role_title: "Backend Intern",
        status: "interview",
        next_reminder_at: "2026-06-16T08:00:00.000Z",
      }),
      makeApp({
        id: "closed-rejected",
        company: "Old Co",
        role_title: "Intern",
        status: "rejected",
        next_reminder_at: "2026-06-15T13:00:00.000Z",
      }),
      makeApp({
        id: "closed-withdrawn",
        company: "Other Co",
        role_title: "Intern",
        status: "withdrawn",
        next_reminder_at: "2026-06-15T14:00:00.000Z",
      }),
      makeApp({
        id: "no-reminder",
        company: "Grab",
        role_title: "SWE Intern",
        status: "saved",
        next_reminder_at: null,
      }),
    ];

    const reminders = getUpcomingReminders(apps, { now, limit: 2 });
    expect(reminders).toHaveLength(2);
    expect(reminders[0]).toMatchObject({
      id: "overdue",
      company: "GCash",
      isOverdue: true,
    });
    expect(reminders[1]).toMatchObject({
      id: "soon",
      company: "Maya",
      isOverdue: false,
    });
  });
});
