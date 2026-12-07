"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  Eye,
  EyeClosed,
  Lock,
  Mail,
  User,
  WarningCircle,
} from "iconoir-react";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";
import { GoogleOAuthButton } from "@/components/auth/google-oauth-button";
import { signUpAction } from "@/lib/auth/actions";
import { evaluatePasswordStrength } from "@/lib/auth/schemas";

export function SignupForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null
  );
  const [isPending, startTransition] = useTransition();
  const submitFeedback = useActionFeedback();
  const passwordStrength = evaluatePasswordStrength(password);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    submitFeedback.setLoading();

    startTransition(async () => {
      const result = await signUpAction({
        fullName,
        email,
        password,
        confirmPassword,
      });

      if (!result) return;

      if (result.ok && result.requiresEmailConfirmation) {
        submitFeedback.setSuccess();
        setConfirmationMessage(
          result.message ??
            "Check your email to confirm your account, then sign in."
        );
        return;
      }

      if (!result.ok) {
        setError(result.error ?? "Unable to create account. Please try again.");
        setFieldErrors(result.fieldErrors ?? {});
        submitFeedback.setError();
      }
    });
  }

  if (confirmationMessage) {
    return (
      <div className="space-y-4 py-2">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--tone-green-pale)] text-[var(--status-positive)]">
          <CheckCircle className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Check your inbox
          </h2>
          <p className="text-sm text-[var(--ink-secondary)]">
            {confirmationMessage}
          </p>
        </div>
        <Link
          href="/login"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--ink-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] transition-opacity hover:opacity-90"
        >
          <span>Continue to Sign in</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-3 text-xs font-medium text-[#be123c]"
        >
          <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{error}</span>
        </div>
      ) : null}

      <GoogleOAuthButton
        label="Continue with Google"
        onError={(msg) => setError(msg)}
      />

      <div className="relative flex items-center py-0.5" aria-hidden="true">
        <div className="flex-1 border-t border-[var(--border-hairline)]" />
        <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
          or
        </span>
        <div className="flex-1 border-t border-[var(--border-hairline)]" />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="signup-name"
          className="block text-xs font-semibold text-[var(--ink-secondary)]"
        >
          Full name
        </label>
        <div className="relative">
          <User
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            strokeWidth={1.8}
          />
          <input
            id="signup-name"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Juan Dela Cruz"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (fieldErrors.fullName) {
                setFieldErrors((prev) => ({ ...prev, fullName: "" }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.fullName)}
            className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] pl-10 pr-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
        </div>
        {fieldErrors.fullName ? (
          <p className="text-xs font-medium text-[#be123c]">
            {fieldErrors.fullName}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="signup-email"
          className="block text-xs font-semibold text-[var(--ink-secondary)]"
        >
          Email address
        </label>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            strokeWidth={1.8}
          />
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: "" }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] pl-10 pr-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
        </div>
        {fieldErrors.email ? (
          <p className="text-xs font-medium text-[#be123c]">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="signup-password"
          className="block text-xs font-semibold text-[var(--ink-secondary)]"
        >
          Password
        </label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            strokeWidth={1.8}
          />
          <input
            id="signup-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: "" }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.password)}
            className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] pl-10 pr-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
          <button
            type="button"
            data-cuelume-toggle=""
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-stone)] hover:text-[var(--ink-primary)]"
          >
            {showPassword ? (
              <EyeClosed className="h-4 w-4" strokeWidth={1.8} />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.8} />
            )}
          </button>
        </div>
        {fieldErrors.password ? (
          <p className="text-xs font-medium text-[#be123c]">
            {fieldErrors.password}
          </p>
        ) : null}

        {/* Live Password Strength Meter & Requirements Checklist */}
        <div
          aria-live="polite"
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-cream)] p-3"
        >
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--ink-secondary)]">
              Password strength
            </span>
            <span
              className={`font-mono font-semibold ${
                password.length === 0
                  ? "text-[var(--ink-muted)]"
                  : passwordStrength.score >= 5
                    ? "text-[#17643a]"
                    : passwordStrength.score >= 3
                      ? "text-[#b45309]"
                      : "text-[#be123c]"
              }`}
            >
              {password.length === 0 ? "Required" : passwordStrength.label}
            </span>
          </div>

          <div className="mb-2.5 grid grid-cols-5 gap-1">
            {[0, 1, 2, 3, 4].map((idx) => {
              const filled = password.length > 0 && idx < passwordStrength.score;
              const barColor =
                passwordStrength.score >= 5
                  ? "bg-[#22a055]"
                  : passwordStrength.score >= 3
                    ? "bg-[#f2b01e]"
                    : "bg-[#ef4444]";
              return (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-colors duration-200 ${
                    filled ? barColor : "bg-[var(--border-hairline)]"
                  }`}
                />
              );
            })}
          </div>

          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {passwordStrength.checks.map((check) => (
              <li
                key={check.id}
                className={`flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                  check.met
                    ? "text-[#17643a] dark:text-[#4cd07d]"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                <CheckCircle
                  className={`h-3.5 w-3.5 shrink-0 ${
                    check.met ? "opacity-100" : "opacity-35"
                  }`}
                  strokeWidth={2.2}
                />
                <span>{check.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="signup-confirm-password"
          className="block text-xs font-semibold text-[var(--ink-secondary)]"
        >
          Confirm password
        </label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            strokeWidth={1.8}
          />
          <input
            id="signup-confirm-password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirmPassword) {
                setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-cream)] pl-10 pr-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
        </div>
        {fieldErrors.confirmPassword ? (
          <p className="text-xs font-medium text-[#be123c]">
            {fieldErrors.confirmPassword}
          </p>
        ) : null}
      </div>

      <ActionButton
        type="submit"
        status={submitFeedback.status}
        loading={isPending}
        idleIcon={<ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} />}
        loadingLabel="Creating account…"
        successLabel="Created"
        errorLabel="Try again"
        emphasis="strong"
        className="mt-2 h-11 w-full rounded-full bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
      >
        Create account
      </ActionButton>
    </form>
  );
}
