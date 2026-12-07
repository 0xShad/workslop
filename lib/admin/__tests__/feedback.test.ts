import { describe, expect, it } from "vitest";
import {
  filterAdminFeedback,
  type AdminFeedbackRow,
} from "@/lib/admin/feedback";

const SAMPLE_FEEDBACK: AdminFeedbackRow[] = [
  {
    id: "1",
    userId: "u1",
    userEmail: "maria@up.edu.ph",
    userFullName: "Maria Santos",
    userAvatarUrl: "",
    category: "bug",
    title: "Walkthrough keeps looping after onboarding",
    message: "Every time I finish onboarding the Shadrack tour restarts.",
    pagePath: "/app",
    attachmentPath: "u1/screenshot.png",
    attachmentSignedUrl: "https://example.com/signed.png",
    createdAt: "2026-12-07T09:00:00.000Z",
  },
  {
    id: "2",
    userId: "u2",
    userEmail: "juan@dlsu.edu.ph",
    userFullName: "Juan Dela Cruz",
    userAvatarUrl: "",
    category: "suggestion",
    title: "Add dark mode contrast tweak",
    message: "Would love higher contrast on the Kanban cards in dark mode.",
    pagePath: "/app/applications",
    attachmentPath: null,
    attachmentSignedUrl: null,
    createdAt: "2026-12-06T08:00:00.000Z",
  },
  {
    id: "3",
    userId: "u3",
    userEmail: "ana@ateneo.edu",
    userFullName: "Ana Reyes",
    userAvatarUrl: "",
    category: "general",
    title: "Love the AI Resume Studio",
    message: "Super helpful for tailoring my internship resume honestly.",
    pagePath: "/app/studio",
    attachmentPath: null,
    attachmentSignedUrl: null,
    createdAt: "2026-12-05T07:00:00.000Z",
  },
];

describe("filterAdminFeedback", () => {
  it("returns all items when category is 'all' and query is empty", () => {
    const result = filterAdminFeedback(SAMPLE_FEEDBACK, {
      query: "",
      category: "all",
    });
    expect(result).toHaveLength(3);
  });

  it("filters by category", () => {
    const bugs = filterAdminFeedback(SAMPLE_FEEDBACK, {
      query: "",
      category: "bug",
    });
    expect(bugs.map((r) => r.id)).toEqual(["1"]);

    const suggestions = filterAdminFeedback(SAMPLE_FEEDBACK, {
      query: "",
      category: "suggestion",
    });
    expect(suggestions.map((r) => r.id)).toEqual(["2"]);
  });

  it("searches across title, message, user name, email, and page path", () => {
    expect(
      filterAdminFeedback(SAMPLE_FEEDBACK, {
        query: "maria@up.edu.ph",
        category: "all",
      }).map((r) => r.id)
    ).toEqual(["1"]);

    expect(
      filterAdminFeedback(SAMPLE_FEEDBACK, {
        query: "/app/applications",
        category: "all",
      }).map((r) => r.id)
    ).toEqual(["2"]);

    expect(
      filterAdminFeedback(SAMPLE_FEEDBACK, {
        query: "internship resume",
        category: "general",
      }).map((r) => r.id)
    ).toEqual(["3"]);
  });

  it("returns empty when query does not match within selected category", () => {
    const result = filterAdminFeedback(SAMPLE_FEEDBACK, {
      query: "walkthrough",
      category: "suggestion",
    });
    expect(result).toHaveLength(0);
  });
});
