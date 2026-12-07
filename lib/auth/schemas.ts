import { z } from "zod";

export interface PasswordRequirement {
  id: "length" | "uppercase" | "lowercase" | "number" | "special";
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_REQUIREMENTS: ReadonlyArray<PasswordRequirement> = [
  {
    id: "length",
    label: "At least 8 characters",
    test: (pw) => pw.length >= 8 && pw.length <= 72,
  },
  {
    id: "uppercase",
    label: "1 uppercase letter (A–Z)",
    test: (pw) => /[A-Z]/.test(pw),
  },
  {
    id: "lowercase",
    label: "1 lowercase letter (a–z)",
    test: (pw) => /[a-z]/.test(pw),
  },
  {
    id: "number",
    label: "1 number (0–9)",
    test: (pw) => /[0-9]/.test(pw),
  },
  {
    id: "special",
    label: "1 special character (!@#$…)",
    test: (pw) => /[^A-Za-z0-9\s]/.test(pw),
  },
];

export interface PasswordStrengthSummary {
  score: number;
  label: "Weak" | "Fair" | "Good" | "Strong";
  checks: Array<{ id: PasswordRequirement["id"]; label: string; met: boolean }>;
  allMet: boolean;
}

export function evaluatePasswordStrength(
  password: string
): PasswordStrengthSummary {
  const checks = PASSWORD_REQUIREMENTS.map((req) => ({
    id: req.id,
    label: req.label,
    met: req.test(password),
  }));
  const score = checks.filter((c) => c.met).length;
  const label: PasswordStrengthSummary["label"] =
    score >= 5 ? "Strong" : score >= 4 ? "Good" : score >= 2 ? "Fair" : "Weak";

  return {
    score,
    label,
    checks,
    allMet: score === PASSWORD_REQUIREMENTS.length,
  };
}

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  .regex(/[A-Z]/, "Password must include at least 1 uppercase letter.")
  .regex(/[a-z]/, "Password must include at least 1 lowercase letter.")
  .regex(/[0-9]/, "Password must include at least 1 number.")
  .regex(
    /[^A-Za-z0-9\s]/,
    "Password must include at least 1 special character."
  );

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .email("Enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
});

export type SignInInput = z.infer<typeof signInSchema>;

export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Please enter your full name (at least 2 characters).")
      .max(100, "Full name must be 100 characters or fewer."),
    email: z
      .string()
      .trim()
      .min(1, "Please enter your email address.")
      .email("Enter a valid email address."),
    password: strongPasswordSchema,
    confirmPassword: z
      .string()
      .min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type SignUpInput = z.infer<typeof signUpSchema>;

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  requiresEmailConfirmation?: boolean;
  message?: string;
}

export function sanitizeRedirectPath(
  nextPath: string | null | undefined
): string {
  if (!nextPath) return "/app";
  if (
    (nextPath.startsWith("/app") || nextPath.startsWith("/admin")) &&
    !nextPath.startsWith("//") &&
    !nextPath.includes("://")
  ) {
    return nextPath;
  }
  return "/app";
}
