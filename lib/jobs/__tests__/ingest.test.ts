import { describe, expect, it } from "vitest";
import {
  extractSkillsFromText,
  inferEmploymentType,
  inferWorkMode,
  isEarlyCareerPhJob,
  normalizeIngestBatch,
  parseSalaryRange,
  stripHtmlToText,
  verifyIngestSecret,
} from "@/lib/jobs/ingest";

describe("verifyIngestSecret", () => {
  it("accepts matching Bearer token and x-ingest-secret header", () => {
    const secret = "super-secret-n8n-token-1234";
    expect(
      verifyIngestSecret(
        new Headers({ authorization: `Bearer ${secret}` }),
        secret
      )
    ).toBe(true);
    expect(
      verifyIngestSecret(new Headers({ "x-ingest-secret": secret }), secret)
    ).toBe(true);
  });

  it("rejects missing, wrong, or short secrets", () => {
    const secret = "super-secret-n8n-token-1234";
    expect(verifyIngestSecret(new Headers(), secret)).toBe(false);
    expect(
      verifyIngestSecret(
        new Headers({ authorization: "Bearer wrong-secret-token-1234" }),
        secret
      )
    ).toBe(false);
    expect(
      verifyIngestSecret(
        new Headers({ authorization: "Bearer short" }),
        "short"
      )
    ).toBe(false);
  });
});

describe("normalization helpers", () => {
  it("infers work mode from messy text", () => {
    expect(inferWorkMode("Work from home", "Makati", "Dev", "")).toBe("remote");
    expect(inferWorkMode(undefined, "BGC (Hybrid)", "Intern", "")).toBe("hybrid");
    expect(inferWorkMode(undefined, "Cebu IT Park", "QA OJT", "")).toBe("onsite");
  });

  it("infers employment type with internship/OJT precedence", () => {
    expect(inferEmploymentType("Full-time", "Backend Developer OJT", "")).toBe(
      "ojt"
    );
    expect(inferEmploymentType(undefined, "Frontend Engineering Intern", "")).toBe(
      "internship"
    );
    expect(inferEmploymentType("Part Time", "Social Media Assistant", "")).toBe(
      "part_time"
    );
    expect(inferEmploymentType("Full time", "Junior Software Engineer", "")).toBe(
      "full_time"
    );
  });

  it("parses PHP salary ranges from messy salaryText", () => {
    expect(
      parseSalaryRange({ salaryText: "₱25,000 - ₱35,000 per month" })
    ).toEqual({
      salaryMin: 25000,
      salaryMax: 35000,
      currency: "PHP",
    });

    expect(parseSalaryRange({ salaryText: "PHP 18k to 22k" })).toEqual({
      salaryMin: 18000,
      salaryMax: 22000,
      currency: "PHP",
    });
  });

  it("extracts canonical skills from job title and description", () => {
    const skills = extractSkillsFromText(
      "Junior Frontend Developer (React & TypeScript)",
      "Build responsive web apps using Next.js, Tailwind CSS, REST APIs, and Git. Experience with Figma and PostgreSQL is a plus."
    );
    expect(skills).toEqual(
      expect.arrayContaining([
        "TypeScript",
        "React",
        "Next.js",
        "Tailwind CSS",
        "REST APIs",
        "Git",
        "Figma",
        "PostgreSQL",
      ])
    );
  });

  it("strips HTML tags cleanly", () => {
    expect(stripHtmlToText("<p>Build <b>React</b> &amp; UI<br/>Fast</p>")).toBe(
      "Build React & UI\nFast"
    );
  });
});

describe("isEarlyCareerPhJob", () => {
  it("allows PH internships, OJT, fresh grad, and junior roles", () => {
    expect(
      isEarlyCareerPhJob({
        title: "Frontend Engineering Intern",
        location: "BGC, Taguig",
        countryCode: "PH",
        description: "Great internship opportunity.",
        employmentType: "internship",
      })
    ).toBe(true);

    expect(
      isEarlyCareerPhJob({
        title: "Junior Full-Stack Engineer (Fresh Grad)",
        location: "Makati City, Philippines",
        countryCode: "PH",
        description: "0-2 years experience welcome.",
        employmentType: "full_time",
      })
    ).toBe(true);
  });

  it("filters out senior, manager, and high-experience roles", () => {
    expect(
      isEarlyCareerPhJob({
        title: "Senior Backend Engineer",
        location: "Makati City, PH",
        countryCode: "PH",
        description: "Lead our backend platform.",
        employmentType: "full_time",
      })
    ).toBe(false);

    expect(
      isEarlyCareerPhJob({
        title: "Software Engineer",
        location: "Manila, Philippines",
        countryCode: "PH",
        description: "Requires 5+ years of experience building distributed systems.",
        employmentType: "full_time",
      })
    ).toBe(false);
  });
});

describe("normalizeIngestBatch", () => {
  it("normalizes valid early-career PH jobs, filters senior roles, deduplicates, and rejects unsafe URLs", () => {
    const result = normalizeIngestBatch([
      {
        externalId: "kalibrr-101",
        title: "UI/UX Design Intern",
        company: "Haraya Digital",
        location: "Remote (Philippines)",
        salaryText: "₱15,000 - ₱18,000 / month",
        description: "<p>Design clean interfaces in Figma with wireframing & prototyping.</p>",
        applyUrl: "https://www.kalibrr.com/c/haraya/jobs/101",
      },
      // Duplicate externalId in same batch should be deduplicated
      {
        externalId: "kalibrr-101",
        title: "UI/UX Design Intern",
        company: "Haraya Digital",
        location: "Remote (Philippines)",
        applyUrl: "https://www.kalibrr.com/c/haraya/jobs/101",
      },
      // Senior role should be filtered out (not rejected)
      {
        externalId: "kalibrr-102",
        title: "Senior Engineering Manager",
        company: "BigCorp PH",
        location: "BGC, Taguig",
        applyUrl: "https://www.kalibrr.com/c/bigcorp/jobs/102",
      },
      // Unsafe applyUrl should be rejected
      {
        externalId: "kalibrr-103",
        title: "Junior QA Tester",
        company: "Sketchy Inc",
        location: "Cebu City",
        applyUrl: "javascript:alert(1)",
      },
    ]);

    expect(result.normalized).toHaveLength(1);
    expect(result.normalized[0]).toMatchObject({
      externalId: "kalibrr-101",
      title: "UI/UX Design Intern",
      workMode: "remote",
      employmentType: "internship",
      salaryMin: 15000,
      salaryMax: 18000,
      currency: "PHP",
    });
    expect(result.normalized[0].requiredSkills).toEqual(
      expect.arrayContaining(["Figma", "UI Design", "Wireframing", "Prototyping"])
    );
    expect(result.filteredOutCount).toBe(1);
    expect(result.rejected).toHaveLength(1);
    expect(result.rejected[0].externalId).toBe("kalibrr-103");
  });
});
