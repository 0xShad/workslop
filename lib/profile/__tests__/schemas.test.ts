import { describe, expect, it } from "vitest";
import {
  AVATAR_MAX_BYTES,
  experienceIdSchema,
  experienceSchema,
  extractOwnedAvatarStoragePath,
  normalizeTagList,
  profileSchema,
  validateAvatarMeta,
} from "@/lib/profile/schemas";

describe("profile schemas", () => {
  describe("profileSchema", () => {
    it("accepts a complete valid student profile", () => {
      const result = profileSchema.safeParse({
        fullName: "Juan Dela Cruz",
        careerStage: "student_intern",
        university: "University of the Philippines Diliman",
        degree: "BS Computer Science",
        graduationYear: 2026,
        location: "Quezon City, PH",
        targetRoles: ["Frontend Developer Intern", "Software Engineer Intern"],
        skills: ["TypeScript", "React", "PostgreSQL"],
        bio: "CS senior building accessible web apps.",
      });

      expect(result.success).toBe(true);
    });

    it("rejects missing full name or invalid career stage", () => {
      expect(
        profileSchema.safeParse({
          fullName: "   ",
          careerStage: "student_intern",
        }).success
      ).toBe(false);

      expect(
        profileSchema.safeParse({
          fullName: "Juan Dela Cruz",
          careerStage: "executive",
        }).success
      ).toBe(false);
    });

    it("rejects out-of-range graduation years", () => {
      expect(
        profileSchema.safeParse({
          fullName: "Juan Dela Cruz",
          careerStage: "fresh_grad",
          graduationYear: 1950,
        }).success
      ).toBe(false);

      expect(
        profileSchema.safeParse({
          fullName: "Juan Dela Cruz",
          careerStage: "fresh_grad",
          graduationYear: 2099,
        }).success
      ).toBe(false);
    });

    it("enforces max 30 skills and max 10 target roles", () => {
      const tooManySkills = Array.from({ length: 31 }, (_, i) => `Skill ${i}`);
      expect(
        profileSchema.safeParse({
          fullName: "Juan Dela Cruz",
          careerStage: "fresh_grad",
          skills: tooManySkills,
        }).success
      ).toBe(false);

      const tooManyRoles = Array.from({ length: 11 }, (_, i) => `Role ${i}`);
      expect(
        profileSchema.safeParse({
          fullName: "Juan Dela Cruz",
          careerStage: "fresh_grad",
          targetRoles: tooManyRoles,
        }).success
      ).toBe(false);
    });
  });

  describe("experienceSchema", () => {
    it("accepts valid internship/project/org/work experience", () => {
      const result = experienceSchema.safeParse({
        type: "internship",
        title: "Software Engineering Intern",
        organization: "Kumu",
        startDate: "Jun 2025",
        endDate: "Aug 2025",
        bullets: [
          "Shipped a responsive onboarding checklist used by 2,000+ new creators.",
        ],
        skillsUsed: ["React", "TypeScript"],
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty title or invalid type", () => {
      expect(
        experienceSchema.safeParse({
          type: "project",
          title: "",
        }).success
      ).toBe(false);

      expect(
        experienceSchema.safeParse({
          type: "hobby",
          title: "Chess Club",
        }).success
      ).toBe(false);
    });
  });

  describe("experienceIdSchema", () => {
    it("accepts valid UUIDs and rejects malformed IDs", () => {
      expect(
        experienceIdSchema.safeParse({
          id: "550e8400-e29b-41d4-a716-446655440000",
        }).success
      ).toBe(true);

      expect(
        experienceIdSchema.safeParse({ id: "not-a-uuid" }).success
      ).toBe(false);
    });
  });

  describe("normalizeTagList", () => {
    it("trims, removes blanks, deduplicates case-insensitively, and caps length", () => {
      const normalized = normalizeTagList(
        [" React ", "react", "", "  TypeScript", "TYPESCRIPT", "SQL", "Git"],
        3
      );
      expect(normalized).toEqual(["React", "TypeScript", "SQL"]);
    });
  });

  describe("avatar validation & storage path helpers", () => {
    it("accepts JPG, PNG, and WebP up to 2 MB", () => {
      expect(
        validateAvatarMeta({ type: "image/jpeg", size: 512_000 })
      ).toEqual({ ok: true, ext: "jpg", mimeType: "image/jpeg" });
      expect(
        validateAvatarMeta({ type: "image/png", size: 1_000_000 })
      ).toEqual({ ok: true, ext: "png", mimeType: "image/png" });
      expect(
        validateAvatarMeta({ type: "image/webp", size: AVATAR_MAX_BYTES })
      ).toEqual({ ok: true, ext: "webp", mimeType: "image/webp" });
    });

    it("rejects unsupported MIME types, empty files, and oversized files", () => {
      expect(
        validateAvatarMeta({ type: "image/gif", size: 100_000 }).ok
      ).toBe(false);
      expect(
        validateAvatarMeta({ type: "image/png", size: 0 }).ok
      ).toBe(false);
      expect(
        validateAvatarMeta({ type: "image/jpeg", size: AVATAR_MAX_BYTES + 1 }).ok
      ).toBe(false);
    });

    it("extracts owned Supabase storage paths and ignores external or foreign paths", () => {
      const uid = "user-123";
      expect(
        extractOwnedAvatarStoragePath(
          `https://proj.supabase.co/storage/v1/object/public/avatars/${uid}/avatar-170000.webp`,
          uid
        )
      ).toBe(`${uid}/avatar-170000.webp`);

      expect(
        extractOwnedAvatarStoragePath(
          "https://lh3.googleusercontent.com/a/google-photo",
          uid
        )
      ).toBeNull();

      expect(
        extractOwnedAvatarStoragePath(
          "https://proj.supabase.co/storage/v1/object/public/avatars/other-user/avatar-1.png",
          uid
        )
      ).toBeNull();
    });
  });
});
