import { describe, expect, it } from "vitest";
import { earlyAccessSchema, submitEarlyAccess } from "@/lib/early-access";

describe("early access validation", () => {
  it("accepts valid email with optional career stage", () => {
    const result = earlyAccessSchema.safeParse({
      email: "  Alex@Ateneo.edu  ",
      stage: "student_intern",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("Alex@Ateneo.edu");
      expect(result.data.stage).toBe("student_intern");
    }
  });

  it("accepts valid email without stage", () => {
    const result = earlyAccessSchema.safeParse({
      email: "freshgrad@gmail.com",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid emails and invalid stages", () => {
    expect(earlyAccessSchema.safeParse({ email: "" }).success).toBe(false);
    expect(earlyAccessSchema.safeParse({ email: "invalid-email" }).success).toBe(
      false
    );
    expect(
      earlyAccessSchema.safeParse({
        email: "valid@email.com",
        stage: "invalid_stage",
      }).success
    ).toBe(false);
  });

  it("lowercases email on submitEarlyAccess", async () => {
    const res = await submitEarlyAccess({
      email: "  Student@UP.edu.ph ",
      stage: "fresh_grad",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.entry.email).toBe("student@up.edu.ph");
      expect(res.entry.stage).toBe("fresh_grad");
    }
  });

  it("returns fieldError on invalid submitEarlyAccess input", async () => {
    const res = await submitEarlyAccess({ email: "bad" });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.fieldError).toContain("valid email");
    }
  });
});
