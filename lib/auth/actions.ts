"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  sanitizeRedirectPath,
  signInSchema,
  signUpSchema,
  type AuthActionResult,
} from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/server";

function extractFieldErrors(
  issues: { path: PropertyKey[]; message: string }[]
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export async function signUpAction(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<AuthActionResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your details.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const headerStore = await headers();
  const origin =
    headerStore.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000";

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
      },
      emailRedirectTo: `${origin}/auth/callback?next=/app?tour=1`,
    },
  });

  if (error) {
    return {
      ok: false,
      error: error.message,
    };
  }

  if (data.user && !data.session) {
    return {
      ok: true,
      requiresEmailConfirmation: true,
      message:
        "We sent a confirmation link to your email. Open it to activate your account and start onboarding.",
    };
  }

  if (data.user && data.session) {
    // Ensure a profile row exists even if the DB trigger hasn't run yet.
    await supabase
      .from("profiles")
      .upsert(
        {
          id: data.user.id,
          full_name: parsed.data.fullName,
        },
        { onConflict: "id" }
      );
  }

  revalidatePath("/", "layout");
  redirect("/app?tour=1");
}

export async function signInAction(input: {
  email: string;
  password: string;
  nextPath?: string | null;
}): Promise<AuthActionResult> {
  const parsed = signInSchema.safeParse({
    email: input.email,
    password: input.password,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your credentials.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
  });

  if (error) {
    return {
      ok: false,
      error:
        error.message === "Invalid login credentials"
          ? "Incorrect email or password. Please try again."
          : error.message,
    };
  }

  let destination = sanitizeRedirectPath(input.nextPath);

  if (data.user?.app_metadata?.role === "admin") {
    destination = destination.startsWith("/admin") ? destination : "/admin";
  } else if (data.user && destination === "/app") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile && !profile.onboarding_completed) {
      destination = "/app?tour=1";
    }
  }

  revalidatePath("/", "layout");
  redirect(destination);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
