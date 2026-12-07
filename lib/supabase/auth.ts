import type { SupabaseClient } from "@supabase/supabase-js";

export interface AuthenticatedClaimUser {
  id: string;
  email: string | undefined;
  fullNameMeta: string;
  avatarUrlMeta: string;
  isAdmin: boolean;
}

function readTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Validates the current Supabase JWT locally via JWKS (when asymmetric keys are enabled)
 * instead of making an external Auth HTTP round-trip on every read-only page navigation.
 * Falls back transparently to server validation when symmetric secrets are configured.
 */
export async function getAuthenticatedUserFromClaims(
  supabase: SupabaseClient
): Promise<AuthenticatedClaimUser | null> {
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) {
    return null;
  }

  const claims = data.claims as Record<string, unknown>;
  const sub = readTrimmedString(claims.sub);
  if (!sub) {
    return null;
  }

  const email = readTrimmedString(claims.email) || undefined;
  const userMetadata =
    claims.user_metadata && typeof claims.user_metadata === "object"
      ? (claims.user_metadata as Record<string, unknown>)
      : {};
  const appMetadata =
    claims.app_metadata && typeof claims.app_metadata === "object"
      ? (claims.app_metadata as Record<string, unknown>)
      : {};

  const fullNameMeta =
    readTrimmedString(userMetadata.full_name) ||
    readTrimmedString(userMetadata.name);
  const avatarUrlMeta =
    readTrimmedString(userMetadata.avatar_url) ||
    readTrimmedString(userMetadata.picture);

  // Only app_metadata (server-controlled) is ever trusted for authorization decisions.
  const isAdmin = appMetadata.role === "admin";

  return {
    id: sub,
    email,
    fullNameMeta,
    avatarUrlMeta,
    isAdmin,
  };
}
