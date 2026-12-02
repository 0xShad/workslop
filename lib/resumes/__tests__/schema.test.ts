import { describe, expect, it } from "vitest";
import type { ExperienceRecord, ProfileRecord } from "@/lib/profile/schemas";
import {
  buildResumeContentFromProfile,
  createResumeSchema,
  formatDisplayUrl,
  isSafeResumeUrl,
  moveItem,
  parseResumeContent,
  resumeContentSchema,
  resumeLinkSchema,
  updateResumeSchema,
} from "@/lib/resumes/schema";

describe("resumeLinkSchema & isSafeResumeUrl", () => {
  it("accepts empty strings and valid http/https URLs", () => {
    expect(isSafeResumeUrl("")).toBe(true);
    expect(isSafeResumeUrl("https://github.com/student-dev")).toBe(true);
    expect(isSafeResumeUrl("http://portfolio.example.ph/work")).toBe(true);

    const parsed = resumeLinkSchema.safeParse({
      id: "lnk-1",
      label: "GitHub",
      url: "https://github.com/student-dev",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects unsafe protocols such as javascript:, data:, and file:", () => {
    expect(isSafeResumeUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeResumeUrl("data:text/html,<script>alert(1)</script>")).toBe(
      false
    );
    expect(isSafeResumeUrl("vbscript:msgbox(1)")).toBe(false);
    expect(isSafeResumeUrl("file:///etc/passwd")).toBe(false);
    expect(isSafeResumeUrl("not-a-url")).toBe(false);

    const parsed = resumeLinkSchema.safeParse({
      id: "lnk-bad",
      label: "Bad",
      url: "javascript:alert('xss')",
    });
    expect(parsed.success).toBe(false);
  });

  it("formats display URLs cleanly for ATS output", () => {
    expect(formatDisplayUrl("https://www.github.com/juandelacruz/")).toBe(
      "github.com/juandelacruz"
    );
    expect(formatDisplayUrl("http://linkedin.com/in/juan/")).toBe(
      "linkedin.com/in/juan"
    );
  });
});

describe("resumeContentSchema", () => {
  it("normalizes, sanitizes control characters, and deduplicates skills", () => {
    const parsed = resumeContentSchema.parse({
      contact: {
        fullName: "  Maria\u0007 Santos  ",
        email: "maria@up.edu.ph",
        phone: "+63 917 123 4567",
        location: "Quezon City, PH",
        links: [
          {
            id: "lnk-1",
            label: "Portfolio",
            url: "https://mariasantos.dev",
          },
        ],
      },
      summary: "  CS senior focused on frontend engineering.\u0000  ",
      education: [
        {
          id: "edu-1",
          school: "University of the Philippines Diliman",
          degree: "BS Computer Science",
          field: "",
          graduationDate: "2026",
          honors: "University Scholar",
        },
      ],
      experience: [
        {
          id: "exp-1",
          type: "internship",
          title: "Frontend Intern",
          organization: "Kalibrr",
          location: "Makati",
          startDate: "Jun 2025",
          endDate: "Aug 2025",
          bullets: ["Built accessible React forms."],
        },
      ],
      skills: ["TypeScript", "typescript", " React ", "SQL", "react"],
    });

    expect(parsed.contact.fullName).toBe("Maria Santos");
    expect(parsed.summary).toBe("CS senior focused on frontend engineering.");
    expect(parsed.skills).toEqual(["TypeScript", "React", "SQL"]);
  });

  it("rejects invalid email addresses in contact", () => {
    const result = resumeContentSchema.safeParse({
      contact: {
        fullName: "Juan",
        email: "not-an-email",
      },
    });
    expect(result.success).toBe(false);
  });

  it("falls back safely via parseResumeContent on malformed JSONB", () => {
    const fallback = parseResumeContent({
      contact: { email: "invalid-email" },
    });
    expect(fallback.contact.email).toBe("");
    expect(fallback.experience).toEqual([]);
    expect(fallback.skills).toEqual([]);
  });
});

describe("buildResumeContentFromProfile", () => {
  it("never fabricates schools, skills, or experience for an empty profile", () => {
    const emptyProfile: ProfileRecord = {
      id: "user-1",
      full_name: "",
      career_stage: null,
      university: "",
      degree: "",
      graduation_year: null,
      location: "",
      target_roles: [],
      skills: [],
      bio: "",
      onboarding_completed: false,
    };

    const content = buildResumeContentFromProfile(
      emptyProfile,
      "freshgrad@example.ph",
      []
    );

    expect(content.contact.fullName).toBe("");
    expect(content.contact.email).toBe("freshgrad@example.ph");
    expect(content.summary).toBe("");
    expect(content.education).toEqual([]);
    expect(content.experience).toEqual([]);
    expect(content.skills).toEqual([]);
  });

  it("maps a populated profile and real experiences accurately", () => {
    const profile: ProfileRecord = {
      id: "user-2",
      full_name: "Ana Reyes",
      career_stage: "fresh_grad",
      university: "De La Salle University",
      degree: "BS Information Systems",
      graduation_year: 2026,
      location: "Manila, Philippines",
      target_roles: ["Product Analyst", "Junior Software Engineer"],
      skills: ["SQL", "Python", "sql", "Next.js"],
      bio: "Detail-oriented fresh grad building practical web tools.",
      onboarding_completed: true,
    };

    const experiences: ExperienceRecord[] = [
      {
        id: "exp-db-1",
        user_id: "user-2",
        type: "internship",
        title: "Data Analyst Intern",
        organization: "GCash",
        start_date: "Jan 2026",
        end_date: "Apr 2026",
        bullets: ["Automated weekly KPI dashboards in SQL.", "   "],
        skills_used: ["SQL"],
        created_at: "2026-05-01T00:00:00Z",
      },
      {
        id: "exp-db-2",
        user_id: "user-2",
        type: "project",
        title: "Campus Queue Tracker",
        organization: "DLSU Capstone",
        start_date: "Sep 2025",
        end_date: "Dec 2025",
        bullets: ["Shipped real-time queue status page for 500+ students."],
        skills_used: ["Next.js"],
        created_at: "2026-01-01T00:00:00Z",
      },
    ];

    const content = buildResumeContentFromProfile(
      profile,
      "ana.reyes@dlsu.edu.ph",
      experiences
    );

    expect(content.contact.fullName).toBe("Ana Reyes");
    expect(content.contact.email).toBe("ana.reyes@dlsu.edu.ph");
    expect(content.contact.location).toBe("Manila, Philippines");
    expect(content.summary).toBe(
      "Detail-oriented fresh grad building practical web tools."
    );
    expect(content.education).toHaveLength(1);
    expect(content.education[0]).toMatchObject({
      school: "De La Salle University",
      degree: "BS Information Systems",
      graduationDate: "2026",
    });
    expect(content.experience).toHaveLength(2);
    expect(content.experience[0]).toMatchObject({
      id: "exp-db-1",
      type: "internship",
      title: "Data Analyst Intern",
      organization: "GCash",
      bullets: ["Automated weekly KPI dashboards in SQL."],
    });
    expect(content.skills).toEqual(["SQL", "Python", "Next.js"]);
  });
});

describe("moveItem", () => {
  it("reorders items up and down immutably", () => {
    const list = ["A", "B", "C", "D"] as const;

    expect(moveItem(list, 2, 1)).toEqual(["A", "C", "B", "D"]);
    expect(moveItem(list, 0, 3)).toEqual(["B", "C", "D", "A"]);
    // Original array remains untouched
    expect(list).toEqual(["A", "B", "C", "D"]);
  });

  it("returns a shallow copy when indices are out of bounds or identical", () => {
    const list = ["X", "Y"];
    expect(moveItem(list, 0, -1)).toEqual(["X", "Y"]);
    expect(moveItem(list, 1, 2)).toEqual(["X", "Y"]);
    expect(moveItem(list, 1, 1)).toEqual(["X", "Y"]);
  });
});

describe("createResumeSchema & updateResumeSchema", () => {
  it("requires a non-empty title and validates template keys", () => {
    expect(
      createResumeSchema.safeParse({
        title: "   ",
        targetRole: "Intern",
        templateKey: "clean-ats",
      }).success
    ).toBe(false);

    expect(
      createResumeSchema.safeParse({
        title: "Software Intern 2026",
        targetRole: "Frontend Intern",
        templateKey: "modern-minimal",
      }).success
    ).toBe(true);

    expect(
      updateResumeSchema.safeParse({
        title: "Main Resume",
        targetRole: "Backend Engineer",
        templateKey: "invalid-template",
        content: {},
      }).success
    ).toBe(false);
  });
});
