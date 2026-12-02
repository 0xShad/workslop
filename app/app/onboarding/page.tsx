import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingFlow } from "@/components/profile/onboarding-flow";
import { getAuthenticatedProfileData } from "@/lib/profile/queries";

export const metadata: Metadata = {
  title: "Onboarding · workslop",
  description: "Set up your workslop student profile in three quick steps.",
};

function OnboardingSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--surface-cream)] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="h-12 animate-pulse rounded-full bg-[var(--surface-elevated)]" />
        <div className="h-[440px] animate-pulse rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]" />
      </div>
    </div>
  );
}

async function OnboardingContent() {
  const data = await getAuthenticatedProfileData();
  if (!data) {
    redirect("/login");
  }

  return <OnboardingFlow profile={data.profile} />;
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<OnboardingSkeleton />}>
      <OnboardingContent />
    </Suspense>
  );
}
