import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CACHE_TAGS,
  PRIVATE_CACHE_LIFE,
  userCacheTag,
} from "@/lib/cache/tags";
import { getAuthenticatedUserFromClaims } from "@/lib/supabase/auth";

describe("cache tags & private cache config", () => {
  it("formats user-scoped cache tags deterministically", () => {
    expect(userCacheTag("profile", "user-123")).toBe("profile:user-123");
    expect(userCacheTag("applications", "user-123")).toBe(
      "applications:user-123"
    );
    expect(CACHE_TAGS.jobsCatalog).toBe("jobs:catalog");
  });

  it("keeps PRIVATE_CACHE_LIFE.stale >= 30s for Next.js 16 per-link prefetching", () => {
    expect(PRIVATE_CACHE_LIFE.stale).toBeGreaterThanOrEqual(30);
    expect(PRIVATE_CACHE_LIFE.expire).toBeGreaterThanOrEqual(
      PRIVATE_CACHE_LIFE.revalidate
    );
  });
});

describe("getAuthenticatedUserFromClaims", () => {
  it("extracts user metadata and server-controlled admin role from JWT claims", async () => {
    const mockSupabase = {
      auth: {
        getClaims: vi.fn().mockResolvedValue({
          data: {
            claims: {
              sub: "user-abc",
              email: "student@up.edu.ph",
              user_metadata: {
                full_name: " Maria Santos ",
                avatar_url: " https://example.com/a.png ",
                role: "admin", // untrusted user_metadata must NOT grant admin
              },
              app_metadata: {
                role: "user",
              },
            },
          },
          error: null,
        }),
      },
    } as unknown as SupabaseClient;

    const result = await getAuthenticatedUserFromClaims(mockSupabase);

    expect(result).toEqual({
      id: "user-abc",
      email: "student@up.edu.ph",
      fullNameMeta: "Maria Santos",
      avatarUrlMeta: "https://example.com/a.png",
      isAdmin: false,
    });
  });

  it("grants isAdmin only when app_metadata.role is admin", async () => {
    const mockSupabase = {
      auth: {
        getClaims: vi.fn().mockResolvedValue({
          data: {
            claims: {
              sub: "admin-1",
              email: "admin@workslop.ph",
              app_metadata: { role: "admin" },
            },
          },
          error: null,
        }),
      },
    } as unknown as SupabaseClient;

    const result = await getAuthenticatedUserFromClaims(mockSupabase);
    expect(result?.isAdmin).toBe(true);
  });

  it("returns null when claims are missing or errored", async () => {
    const mockSupabase = {
      auth: {
        getClaims: vi.fn().mockResolvedValue({
          data: null,
          error: new Error("invalid jwt"),
        }),
      },
    } as unknown as SupabaseClient;

    const result = await getAuthenticatedUserFromClaims(mockSupabase);
    expect(result).toBeNull();
  });
});
