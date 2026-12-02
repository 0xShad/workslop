import { describe, expect, it } from "vitest";
import {
  sanitizeRedirectPath,
  signInSchema,
  signUpSchema,
} from "@/lib/auth/schemas";

describe("auth schemas", () => {
  describe("signInSchema", () => {
    it("accepts valid email and password", () => {
      const result = signInSchema.safeParse({
        email: "  student@up.edu.ph  ",
        password: "supersecretpassword",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe("student@up.edu.ph");
      }
    });

    it("rejects empty or invalid email", () => {
      expect(
        signInSchema.safeParse({ email: "", password: "password123" }).success
      ).toBe(false);
      expect(
        signInSchema.safeParse({ email: "not-an-email", password: "password123" })
          .success
      ).toBe(false);
    });

    it("rejects empty password", () => {
      const result = signInSchema.safeParse({
        email: "student@up.edu.ph",
        password: "",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("signUpSchema", () => {
    it("accepts valid sign-up payload", () => {
      const result = signUpSchema.safeParse({
        fullName: "Maria Santos",
        email: "maria@dlsu.edu.ph",
        password: "strongpassword123",
        confirmPassword: "strongpassword123",
      });
      expect(result.success).toBe(true);
    });

    it("rejects mismatched passwords", () => {
      const result = signUpSchema.safeParse({
        fullName: "Maria Santos",
        email: "maria@dlsu.edu.ph",
        password: "strongpassword123",
        confirmPassword: "differentpassword",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.path).toContain("confirmPassword");
      }
    });

    it("rejects passwords shorter than 8 characters", () => {
      const result = signUpSchema.safeParse({
        fullName: "Maria Santos",
        email: "maria@dlsu.edu.ph",
        password: "short",
        confirmPassword: "short",
      });
      expect(result.success).toBe(false);
    });

    it("rejects single-character names", () => {
      const result = signUpSchema.safeParse({
        fullName: "A",
        email: "a@dlsu.edu.ph",
        password: "strongpassword123",
        confirmPassword: "strongpassword123",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("sanitizeRedirectPath", () => {
    it("allows internal /app paths", () => {
      expect(sanitizeRedirectPath("/app")).toBe("/app");
      expect(sanitizeRedirectPath("/app/profile")).toBe("/app/profile");
      expect(sanitizeRedirectPath("/app/onboarding")).toBe("/app/onboarding");
    });

    it("blocks open redirects and non-/app paths", () => {
      expect(sanitizeRedirectPath("https://evil.example")).toBe("/app");
      expect(sanitizeRedirectPath("//evil.example")).toBe("/app");
      expect(sanitizeRedirectPath("/login")).toBe("/app");
      expect(sanitizeRedirectPath(undefined)).toBe("/app");
    });
  });
});
