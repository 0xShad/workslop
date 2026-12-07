"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { sanitizeRedirectPath } from "@/lib/auth/schemas";

interface GoogleOAuthButtonProps {
  nextPath?: string;
  label?: string;
  onError?: (message: string) => void;
}

function GoogleGlyph() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.27A7.22 7.22 0 0 1 4.88 12c0-.79.14-1.56.37-2.27v-3.1H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.37l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.63l4 3.1C6.2 6.88 8.86 4.76 12 4.76Z"
      />
    </svg>
  );
}

export function GoogleOAuthButton({
  nextPath,
  label = "Continue with Google",
  onError,
}: GoogleOAuthButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleGoogleSignIn() {
    setLoading(true);
    try {
      const supabase = createClient();
      const safeNext = sanitizeRedirectPath(nextPath);
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      if (safeNext !== "/app") {
        callbackUrl.searchParams.set("next", safeNext);
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        setLoading(false);
        onError?.(
          error.message.toLowerCase().includes("provider is not enabled")
            ? "Google sign-in is not enabled yet in Supabase Authentication settings."
            : "Could not start Google sign-in. Please try again."
        );
      }
    } catch {
      setLoading(false);
      onError?.("Could not connect to Google sign-in. Please try again.");
    }
  }

  return (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={loading}
      className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-cream)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <GoogleGlyph />
      <span>{loading ? "Redirecting to Google…" : label}</span>
    </button>
  );
}
