import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  fullName: string;
}

/**
 * Strictly checks `app_metadata.role === "admin"` (only writable by service_role).
 * NEVER checks user-editable `user_metadata`.
 */
export function isAdminUser(
  user: Pick<User, "app_metadata"> | null | undefined
): boolean {
  return user?.app_metadata?.role === "admin";
}

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdmin | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email || !isAdminUser(user)) {
    return null;
  }

  const fullName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim()) ||
    "workslop Admin";

  return {
    id: user.id,
    email: user.email,
    fullName,
  };
}

export async function requireAdminOrRedirect(): Promise<AuthenticatedAdmin> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!user.email || !isAdminUser(user)) {
    redirect("/app");
  }

  const fullName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim()) ||
    "workslop Admin";

  return {
    id: user.id,
    email: user.email,
    fullName,
  };
}
