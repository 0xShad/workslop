import { describe, expect, it } from "vitest";
import {
  calculateProfileReadiness,
  createEmptyApplicationStats,
  formatCareerStageLabel,
  formatGreetingName,
  getUserInitials,
  summarizeApplicationStats,
  type ReadinessExperienceInput,
  type ReadinessProfileInput,
} from "../readiness";

function makeProfile(
  overrides: Partial<ReadinessProfileInput> = {}
): ReadinessProfileInput {
  return {
    full_name: "",
    career_stage: null,
    university: "",
    degree: "",
    graduation_year: null,
    location: "",
    target_roles: [],
    skills: [],
    bio: "",
    ...overrides,
  };
}

function makeExperience(
  overrides: Partial<ReadinessExperienceInput> = {}
): ReadinessExperienceInput {
  return {
    id: "exp-1",
    type: "project",
    title: "Campus Job Board",
    ...overrides,
  };
}

describe("formatGreetingName", () => {
  it("extracts the first name from fullName", () => {
    expect(
      formatGreetingName({
        fullName: "Juan Dela Cruz",
        fullNameMeta: "Fallback Name",
        email: "juan@example.com",
      })
    ).toBe("Juan");
  });

  it("falls back to fullNameMeta when fullName is empty", () => {
    expect(
      formatGreetingName({
        fullName: "   ",
        fullNameMeta: "Maria Santos",
        email: "maria@example.com",
      })
    ).toBe("Maria");
  });

  it("falls back to email local part when names are missing", () => {
    expect(
      formatGreetingName({
        fullName: "",
        fullNameMeta: "",
        email: "alex.reyes@up.edu.ph",
      })
    ).toBe("alex.reyes");
  });

  it("falls back to 'there' when all fields are empty", () => {
    expect(formatGreetingName({})).toBe("there");
    expect(formatGreetingName({ email: "   " })).toBe("there");
  });

  it("sanitizes control characters and caps overly long names", () => {
    const longName = `${"A".repeat(80)} LastName`;
    const result = formatGreetingName({ fullName: `\u0007  ${longName}` });
    expect(result.length).toBe(40);
    expect(result).toBe("A".repeat(40));
  });
});

describe("getUserInitials", () => {
  it("returns first and last initials for multi-word names", () => {
    expect(getUserInitials("Juan Dela Cruz")).toBe("JC");
  });

  it("returns two uppercase characters for single-word names", () => {
    expect(getUserInitials("Bea")).toBe("BE");
  });

  it("falls back to email local part or WS", () => {
    expect(getUserInitials("", "marco@dlsu.edu.ph")).toBe("MA");
    expect(getUserInitials("", "")).toBe("WS");
  });
});

describe("formatCareerStageLabel", () => {
  it("maps valid career stages to human labels", () => {
    expect(formatCareerStageLabel("student_intern")).toBe("Student / Intern");
    expect(formatCareerStageLabel("fresh_grad")).toBe("Fresh Graduate");
    expect(formatCareerStageLabel("early_career")).toBe("Early-Career");
  });

  it("returns default label when stage is null or undefined", () => {
    expect(formatCareerStageLabel(null)).toBe("Student & Early-Career");
    expect(formatCareerStageLabel(undefined)).toBe("Student & Early-Career");
  });
});

describe("calculateProfileReadiness", () => {
  it("returns 0% for an empty profile with no experiences", () => {
    const result = calculateProfileReadiness(makeProfile(), []);
    expect(result.percentage).toBe(0);
    expect(result.completedCount).toBe(0);
    expect(result.totalCount).toBe(4);
    expect(result.statusLabel).toBe("Just getting started");
    expect(result.items.every((item) => !item.completed)).toBe(true);
  });

  it("requires career stage and location or target role for basics", () => {
    const missingStage = calculateProfileReadiness(
      makeProfile({ full_name: "Ana Cruz", location: "Quezon City" }),
      []
    );
    expect(missingStage.items[0]?.completed).toBe(false);

    const missingLocationAndRole = calculateProfileReadiness(
      makeProfile({ full_name: "Ana Cruz", career_stage: "student_intern" }),
      []
    );
    expect(missingLocationAndRole.items[0]?.completed).toBe(false);

    const completeBasics = calculateProfileReadiness(
      makeProfile({
        full_name: "Ana Cruz",
        career_stage: "student_intern",
        target_roles: ["Frontend Intern"],
      }),
      []
    );
    expect(completeBasics.items[0]?.completed).toBe(true);
    expect(completeBasics.percentage).toBe(25);
    expect(completeBasics.statusLabel).toBe("Building momentum");
  });

  it("requires at least 3 non-empty skills to complete the skills item", () => {
    const twoSkills = calculateProfileReadiness(
      makeProfile({ skills: ["TypeScript", "React", "   "] }),
      []
    );
    expect(twoSkills.items.find((i) => i.id === "skills")?.completed).toBe(
      false
    );

    const threeSkills = calculateProfileReadiness(
      makeProfile({ skills: ["TypeScript", "React", "SQL"] }),
      []
    );
    expect(threeSkills.items.find((i) => i.id === "skills")?.completed).toBe(
      true
    );
  });

  it("returns 75% and 'Almost ready' when three of four sections are done", () => {
    const result = calculateProfileReadiness(
      makeProfile({
        full_name: "Paolo Reyes",
        career_stage: "fresh_grad",
        location: "Makati, PH",
        university: "University of the Philippines",
        degree: "BS Computer Science",
        graduation_year: 2026,
        skills: ["TypeScript", "Next.js", "PostgreSQL"],
      }),
      []
    );

    expect(result.percentage).toBe(75);
    expect(result.completedCount).toBe(3);
    expect(result.statusLabel).toBe("Almost ready");
    expect(result.items.find((i) => i.id === "experiences")?.completed).toBe(
      false
    );
  });

  it("returns 100% and 'Profile ready' when all four sections are complete", () => {
    const result = calculateProfileReadiness(
      makeProfile({
        full_name: "Paolo Reyes",
        career_stage: "fresh_grad",
        target_roles: ["Software Engineer"],
        university: "Ateneo de Manila University",
        degree: "BS Computer Science",
        graduation_year: 2026,
        skills: ["TypeScript", "React", "Node.js", "PostgreSQL"],
      }),
      [makeExperience()]
    );

    expect(result.percentage).toBe(100);
    expect(result.completedCount).toBe(4);
    expect(result.statusLabel).toBe("Profile ready");
    expect(result.items.every((item) => item.completed)).toBe(true);
  });
});

describe("summarizeApplicationStats", () => {
  it("creates zeroed empty stats by default", () => {
    expect(createEmptyApplicationStats()).toEqual({
      saved: 0,
      applied: 0,
      interview: 0,
      offer: 0,
      total: 0,
    });
  });

  it("sums valid counts accurately", () => {
    expect(
      summarizeApplicationStats({
        saved: 4,
        applied: 7,
        interview: 2,
        offer: 1,
      })
    ).toEqual({
      saved: 4,
      applied: 7,
      interview: 2,
      offer: 1,
      total: 14,
    });
  });

  it("clamps negative, non-finite, and fractional counts safely", () => {
    expect(
      summarizeApplicationStats({
        saved: -3,
        applied: Number.NaN,
        interview: 2.9,
        offer: Number.POSITIVE_INFINITY,
      })
    ).toEqual({
      saved: 0,
      applied: 0,
      interview: 2,
      offer: 0,
      total: 2,
    });
  });
});
