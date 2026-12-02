import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in · workslop",
  description: "Sign in to your workslop job search workspace.",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

async function LoginFormWithParams({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const initialError =
    params.error === "auth_callback_failed"
      ? "That confirmation link has expired or is invalid. Please sign in or request a new link."
      : undefined;

  return <LoginForm nextPath={params.next} initialError={initialError} />;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to workslop"
      subtitle="Pick up right where you left off with your profile, resumes, and applications."
      footer={
        <>
          New to workslop?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[var(--accent-primary)] underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<LoginForm />}>
        <LoginFormWithParams searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
