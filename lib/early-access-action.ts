"use server";

import {
  earlyAccessSchema,
  type EarlyAccessEntry,
  type EarlyAccessInput,
  type EarlyAccessResult,
} from "@/lib/early-access";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function submitEarlyAccessAction(
  input: EarlyAccessInput
): Promise<EarlyAccessResult> {
  const parsed = earlyAccessSchema.safeParse(input);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? "Please check your details.";
    return { ok: false, fieldError: firstError };
  }

  const email = parsed.data.email.toLowerCase();
  const stage = parsed.data.stage;

  const entry: EarlyAccessEntry = {
    email,
    stage,
    submittedAt: new Date().toISOString(),
  };

  if (!hasSupabaseEnv()) {
    return { ok: true, entry, persistedToDb: false };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("early_access_signups").insert({
      email,
      stage: stage ?? null,
    });

    if (error) {
      // 23505 = unique_violation (email already registered)
      if (error.code === "23505") {
        return {
          ok: true,
          entry,
          alreadyRegistered: true,
          persistedToDb: true,
        };
      }

      // 42P01 (undefined_table) or PGRST205 (schema cache missing table) when migration hasn't been run yet
      if (error.code === "42P01" || error.code === "PGRST205") {
        return { ok: true, entry, persistedToDb: false };
      }

      return {
        ok: false,
        fieldError: "We couldn't save your email right now. Please try again.",
      };
    }

    return { ok: true, entry, persistedToDb: true };
  } catch {
    return { ok: true, entry, persistedToDb: false };
  }
}
