"use client";

import { useState, useTransition } from "react";
import { ArrowRight, Eye, EyeClosed, Lock, Mail, WarningCircle } from "iconoir-react";
import { ActionButton, useActionFeedback } from "@/components/ui/action-button";
import { GoogleOAuthButton } from "@/components/auth/google-oauth-button";
import { signInAction } from "@/lib/auth/actions";

interface LoginFormProps {
  nextPath?: string;
  initialError?: string;
}

export function LoginForm({ nextPath, initialError }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const submitFeedback = useActionFeedback();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    submitFeedback.setLoading();

    startTransition(async () => {
      const result = await signInAction({
        email,
        password,
        nextPath,
      });

      if (result && !result.ok) {
        setError(result.error ?? "Unable to sign in. Please try again.");
        setFieldErrors(result.fieldErrors ?? {});
        submitFeedback.setError();
      }
    });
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
        nextPath={nextPath}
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
          htmlFor="login-email"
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
            id="login-email"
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
          htmlFor="login-password"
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
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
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
      </div>

      <ActionButton
        type="submit"
        status={submitFeedback.status}
        loading={isPending}
        idleIcon={<ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} />}
        loadingLabel="Signing in…"
        successLabel="Signed in"
        errorLabel="Try again"
        emphasis="strong"
        className="mt-2 h-11 w-full rounded-full bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--ink-inverse)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
      >
        Sign in
      </ActionButton>
    </form>
  );
}
