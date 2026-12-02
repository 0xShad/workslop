import { z } from "zod";

export const CAREER_STAGES = [
  { id: "student_intern", label: "Student / Intern" },
  { id: "fresh_grad", label: "Fresh Grad" },
  { id: "early_career", label: "Early-Career" },
] as const;

export type CareerStage = (typeof CAREER_STAGES)[number]["id"];

export const earlyAccessSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .email("Enter a valid email address."),
  stage: z
    .enum(["student_intern", "fresh_grad", "early_career"])
    .optional(),
});

export type EarlyAccessInput = z.infer<typeof earlyAccessSchema>;

export interface EarlyAccessEntry {
  email: string;
  stage?: CareerStage;
  submittedAt: string;
}

export type EarlyAccessResult =
  | {
      ok: true;
      entry: EarlyAccessEntry;
      alreadyRegistered?: boolean;
      persistedToDb?: boolean;
    }
  | { ok: false; fieldError: string };

const STORAGE_KEY = "workslop_early_access_v1";

export function getSavedEarlyAccess(): EarlyAccessEntry | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "email" in parsed &&
      typeof (parsed as { email: unknown }).email === "string" &&
      "submittedAt" in parsed &&
      typeof (parsed as { submittedAt: unknown }).submittedAt === "string"
    ) {
      return parsed as EarlyAccessEntry;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLocalEarlyAccess(entry: EarlyAccessEntry): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota / private mode errors; confirmation still succeeds
  }
}

/**
 * Pure validation + local persistence helper.
 * The modal uses `submitEarlyAccessAction` for Supabase persistence and falls back locally.
 */
export async function submitEarlyAccess(
  input: EarlyAccessInput
): Promise<EarlyAccessResult> {
  const parsed = earlyAccessSchema.safeParse(input);
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? "Please check your details.";
    return { ok: false, fieldError: firstError };
  }

  const entry: EarlyAccessEntry = {
    email: parsed.data.email.toLowerCase(),
    stage: parsed.data.stage,
    submittedAt: new Date().toISOString(),
  };

  saveLocalEarlyAccess(entry);

  return { ok: true, entry, persistedToDb: false };
}
