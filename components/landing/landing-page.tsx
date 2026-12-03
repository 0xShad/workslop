"use client";

import { useState } from "react";
import { MotionConfig } from "motion/react";
import { Navbar } from "./navbar";
import { Hero } from "./hero";
import { FeaturesGrid } from "./features-grid";
import { HowItWorks } from "./how-it-works";
import { FooterCta } from "./footer-cta";
import { EarlyAccessModal } from "./early-access-modal";

export function LandingPage() {
  const [earlyAccessOpen, setEarlyAccessOpen] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-full flex-1 flex-col overflow-x-clip bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
        <Navbar onOpenEarlyAccess={() => setEarlyAccessOpen(true)} />
        <main className="flex-1">
          <Hero onOpenEarlyAccess={() => setEarlyAccessOpen(true)} />
          <FeaturesGrid />
          <HowItWorks />
        </main>
        <FooterCta onOpenEarlyAccess={() => setEarlyAccessOpen(true)} />
        <EarlyAccessModal
          open={earlyAccessOpen}
          onClose={() => setEarlyAccessOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
