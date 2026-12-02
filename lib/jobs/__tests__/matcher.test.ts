import { describe, expect, it } from "vitest";
import {
  extractUserSkillKeys,
  matchJobToProfile,
  normalizeSkillKey,
} from "@/lib/jobs/matcher";
import {
  filterAndSortMatchedJobs,
  formatSalaryRange,
  jobIdSchema,
  type JobListingRecord,
  type MatchedJobListing,
} from "@/lib/jobs/schemas";
import {
  CuratedPhJobAdapter,
  InProcessJobSyncQueue,
  runAdapterSync,
} from "@/lib/jobs/adapters";
import type { ExperienceRecord, ProfileRecord } from "@/lib/profile/schemas";

function makeJob(overrides: Partial<JobListingRecord> = {}): JobListingRecord {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    source_id: "22222222-2222-4222-8222-222222222222",
    external_id: "ph-fe-intern-bgc",
    title: "Frontend Engineering Intern (React & TypeScript)",
    company: "Maya Labs PH",
    location: "BGC, Taguig, Metro Manila",
    country_code: "PH",
    work_mode: "hybrid",
    employment_type: "internship",
    salary_min: 15000,
    salary_max: 20000,
    currency: "PHP",
    required_skills: ["React", "TypeScript", "Tailwind CSS", "Git"],
    nice_to_have_skills: ["Next.js", "Figma"],
    description: "Build accessible web flows.",
    apply_url: "https://careers.maya.ph",
    posted_at: "2026-11-30T00:00:00.000Z",
    is_active: true,
    created_at: "2026-11-30T00:00:00.000Z",
    ...overrides,
  };
}

function makeProfile(
  overrides: Partial<
    Pick<ProfileRecord, "career_stage" | "location" | "target_roles" | "skills">
  > = {}
) {
  return {
    career_stage: "student_intern" as ProfileRecord["career_stage"],
    location: "Quezon City, Metro Manila",
    target_roles: ["Frontend Developer"],
    skills: ["React", "TypeScript", "Tailwind CSS", "Git"],
    ...overrides,
  };
}

describe("normalizeSkillKey & extractUserSkillKeys", () => {
  it("normalizes common aliases case-insensitively", () => {
    expect(normalizeSkillKey("TS")).toBe("typescript");
    expect(normalizeSkillKey("TypeScript")).toBe("typescript");
    expect(normalizeSkillKey("JS")).toBe("javascript");
    expect(normalizeSkillKey("React.js")).toBe("react");
    expect(normalizeSkillKey("ReactJS")).toBe("react");
    expect(normalizeSkillKey("Postgres")).toBe("postgresql");
    expect(normalizeSkillKey("PostgreSQL")).toBe("postgresql");
    expect(normalizeSkillKey("Tailwind CSS")).toBe("tailwindcss");
    expect(normalizeSkillKey("  Node.js  ")).toBe("nodejs");
  });

  it("combines profile skills and experience skills_used without duplicates", () => {
    const keys = extractUserSkillKeys(
      { skills: ["React.js", "TS"] },
      [
        { skills_used: ["TypeScript", "Postgres", "Next.js"] } as Pick<
          ExperienceRecord,
          "skills_used"
        >,
      ]
    );

    expect(keys.has("react")).toBe(true);
    expect(keys.has("typescript")).toBe(true);
    expect(keys.has("postgresql")).toBe(true);
    expect(keys.has("nextjs")).toBe(true);
    expect(keys.size).toBe(4);
  });
});

describe("matchJobToProfile", () => {
  it("handles an empty profile honestly without fabricating matched skills", () => {
    const job = makeJob();
    const emptyProfile = makeProfile({
      career_stage: null,
      location: "",
      target_roles: [],
      skills: [],
    });

    const result = matchJobToProfile(job, emptyProfile, []);

    expect(result.matchedSkills).toEqual([]);
    expect(result.matchedNiceToHave).toEqual([]);
    expect(result.missingSkills).toEqual([
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Git",
    ]);
    expect(result.score).toBeLessThan(30);
    expect(result.reasons[0]).toContain("Add your real skills");
  });

  it("scores a full required + nice-to-have + stage + role + location match near 100", () => {
    const job = makeJob();
    const profile = makeProfile({
      skills: ["React.js", "TS", "Tailwind", "Git", "Next.js", "Figma"],
      career_stage: "student_intern",
      target_roles: ["Frontend Engineering Intern"],
      location: "Makati City, Metro Manila",
    });

    const result = matchJobToProfile(job, profile, []);

    expect(result.score).toBe(100);
    expect(result.matchedSkills).toEqual([
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Git",
    ]);
    expect(result.missingSkills).toEqual([]);
    expect(result.matchedNiceToHave).toEqual(["Next.js", "Figma"]);
    expect(result.reasons.length).toBeGreaterThanOrEqual(3);
  });

  it("counts skills from experiences[].skills_used in partial matches", () => {
    const job = makeJob();
    const profile = makeProfile({
      skills: ["React"],
      target_roles: [],
    });
    const experiences = [
      { skills_used: ["ts", "Next.js"] },
    ];

    const result = matchJobToProfile(job, profile, experiences);

    expect(result.matchedSkills).toEqual(["React", "TypeScript"]);
    expect(result.missingSkills).toEqual(["Tailwind CSS", "Git"]);
    expect(result.matchedNiceToHave).toEqual(["Next.js"]);
    expect(result.score).toBeGreaterThan(50);
    expect(result.score).toBeLessThan(85);
  });

  it("awards a bonus for nice-to-have skills", () => {
    const job = makeJob();
    const baseProfile = makeProfile({
      skills: ["React", "TypeScript"],
    });
    const withNice = makeProfile({
      skills: ["React", "TypeScript", "Next.js", "Figma"],
    });

    const baseResult = matchJobToProfile(job, baseProfile, []);
    const niceResult = matchJobToProfile(job, withNice, []);

    expect(niceResult.score).toBeGreaterThan(baseResult.score);
    expect(niceResult.matchedNiceToHave).toEqual(["Next.js", "Figma"]);
  });

  it("rewards career stage and remote/location alignment", () => {
    const remoteJob = makeJob({
      work_mode: "remote",
      location: "Remote (Philippines)",
      employment_type: "internship",
    });
    const cebuOnsiteJob = makeJob({
      work_mode: "onsite",
      location: "Cebu IT Park, Cebu City",
      employment_type: "full_time",
    });

    const internInManila = makeProfile({
      career_stage: "student_intern",
      location: "Manila, PH",
      skills: ["React", "TypeScript"],
    });

    const remoteMatch = matchJobToProfile(remoteJob, internInManila, []);
    const cebuMatch = matchJobToProfile(cebuOnsiteJob, internInManila, []);

    expect(remoteMatch.score).toBeGreaterThan(cebuMatch.score);
    expect(
      remoteMatch.reasons.some((r) => r.toLowerCase().includes("remote"))
    ).toBe(true);
  });
});

describe("filterAndSortMatchedJobs & helpers", () => {
  const jobA = makeJob({
    id: "11111111-1111-4111-8111-111111111111",
    title: "Frontend Engineering Intern",
    work_mode: "hybrid",
    employment_type: "internship",
    posted_at: "2026-11-28T00:00:00.000Z",
  });
  const jobB = makeJob({
    id: "33333333-3333-4333-8333-333333333333",
    title: "Junior Full-Stack Engineer",
    company: "PayFlow",
    work_mode: "remote",
    employment_type: "full_time",
    required_skills: ["Node.js", "PostgreSQL"],
    posted_at: "2026-12-01T00:00:00.000Z",
  });

  const items: MatchedJobListing[] = [
    {
      job: jobA,
      match: {
        score: 88,
        matchedSkills: ["React"],
        missingSkills: [],
        matchedNiceToHave: [],
        reasons: [],
      },
    },
    {
      job: jobB,
      match: {
        score: 62,
        matchedSkills: [],
        missingSkills: ["Node.js"],
        matchedNiceToHave: [],
        reasons: [],
      },
    },
  ];

  it("filters by workMode, jobType, query, and savedOnly", () => {
    expect(
      filterAndSortMatchedJobs(items, { workMode: "remote" }).map(
        (i) => i.job.id
      )
    ).toEqual([jobB.id]);

    expect(
      filterAndSortMatchedJobs(items, { jobType: "internship_ojt" }).map(
        (i) => i.job.id
      )
    ).toEqual([jobA.id]);

    expect(
      filterAndSortMatchedJobs(items, { jobType: "fresh_grad" }).map(
        (i) => i.job.id
      )
    ).toEqual([jobB.id]);

    expect(
      filterAndSortMatchedJobs(items, { query: "postgresql" }).map(
        (i) => i.job.id
      )
    ).toEqual([jobB.id]);

    expect(
      filterAndSortMatchedJobs(
        items,
        { savedOnly: true },
        new Set([jobB.id])
      ).map((i) => i.job.id)
    ).toEqual([jobB.id]);
  });

  it("sorts by best_match vs newest deterministically", () => {
    expect(
      filterAndSortMatchedJobs(items, { sortBy: "best_match" }).map(
        (i) => i.job.id
      )
    ).toEqual([jobA.id, jobB.id]);

    expect(
      filterAndSortMatchedJobs(items, { sortBy: "newest" }).map((i) => i.job.id)
    ).toEqual([jobB.id, jobA.id]);
  });

  it("formats PHP salary ranges and validates UUIDs", () => {
    expect(formatSalaryRange(15000, 20000, "PHP")).toBe("₱15,000 – ₱20,000/mo");
    expect(formatSalaryRange(null, null, "PHP")).toBe("");
    expect(
      jobIdSchema.safeParse({
        jobId: "11111111-1111-4111-8111-111111111111",
      }).success
    ).toBe(true);
    expect(jobIdSchema.safeParse({ jobId: "not-a-uuid" }).success).toBe(false);
  });
});

describe("CuratedPhJobAdapter & InProcessJobSyncQueue", () => {
  it("normalizes valid curated jobs and rejects unsafe apply URLs", async () => {
    const adapter = new CuratedPhJobAdapter([
      {
        externalId: "valid-1",
        title: "Frontend Intern",
        company: "Acme PH",
        location: "Makati",
        workMode: "Hybrid",
        employmentType: "Internship",
        applyUrl: "https://acme.ph/jobs/1",
        requiredSkills: ["React"],
      },
      {
        externalId: "unsafe-url-1",
        title: "Suspicious Role",
        company: "Bad Co",
        workMode: "remote",
        employmentType: "full_time",
        applyUrl: "javascript:alert(1)",
      },
    ]);

    const summary = await runAdapterSync(adapter);
    expect(summary.fetchedCount).toBe(2);
    expect(summary.normalizedCount).toBe(1);
    expect(summary.rejectedCount).toBe(1);
    expect(summary.listings[0]?.externalId).toBe("valid-1");
    expect(summary.listings[0]?.workMode).toBe("hybrid");
  });

  it("enqueues and tracks sync status via JobSyncQueue interface", async () => {
    const adapter = new CuratedPhJobAdapter();
    const queue = new InProcessJobSyncQueue([adapter]);

    const enqueued = await queue.enqueueSync({ sourceSlug: "ph-curated" });
    expect(enqueued.sourceSlug).toBe("ph-curated");
    expect(await queue.getStatus(enqueued.jobId)).toBe("completed");

    const missing = await queue.enqueueSync({ sourceSlug: "unknown-source" });
    expect(await queue.getStatus(missing.jobId)).toBe("failed");
  });
});
