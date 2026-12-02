import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, LogOut } from "iconoir-react";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { signOutAction } from "@/lib/auth/actions";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";

export const metadata: Metadata = {
  title: "Profile · workslop",
  description:
    "Manage your student profile, skills, education, projects, and internships.",
};

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-[520px] animate-pulse rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      <div className="h-64 animate-pulse rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
    </div>
  );
}

async function ProfileContent() {
  const data = await getAuthenticatedProfileData();
  if (!data) {
    redirect("/login");
  }

  return (
    <ProfileEditor
      initialProfile={data.profile}
      initialExperiences={data.experiences}
      userEmail={data.user.email}
    />
  );
}

export default function ProfilePage() {
  return (
    <div className="min-h-screen bg-[var(--surface-cream)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-glass)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Workspace</span>
            </Link>

            <Link
              href="/app"
              className="hidden items-center gap-2 text-[15px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:inline-flex"
            >
              <Image
                src="/logo.png"
                alt="workslop logo"
                width={22}
                height={22}
                className="h-[22px] w-[22px] object-contain"
              />
              <span>workslop</span>
            </Link>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-cream)] hover:text-[var(--ink-primary)]"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <Suspense fallback={<ProfileSkeleton />}>
          <ProfileContent />
        </Suspense>
      </main>
    </div>
  );
}
