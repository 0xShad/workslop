"use client";

import { useState } from "react";
import { MotionConfig } from "motion/react";
import { Navbar } from "./navbar";
import { Hero } from "./hero";
import { ProductPreview } from "./product-preview";
import { ReviewArc } from "./review-arc";
import { FeaturesGrid } from "./features-grid";
import { HowItWorks } from "./how-it-works";
import { FooterCta } from "./footer-cta";
import { EarlyAccessModal } from "./early-access-modal";
import { ClickPulse } from "@/components/ui/click-pulse";

export function LandingPage() {
  const [earlyAccessOpen, setEarlyAccessOpen] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-full flex-1 flex-col overflow-x-clip bg-[var(--surface-cream)] text-[var(--ink-primary)]">
        <ClickPulse />
        <Navbar onOpenEarlyAccess={() => setEarlyAccessOpen(true)} />
        <main className="flex-1">
          <Hero onOpenEarlyAccess={() => setEarlyAccessOpen(true)} />
          <div className="py-4 sm:py-6">
            <ProductPreview />
            <ReviewArc />
            <FeaturesGrid />
            <HowItWorks />
          </div>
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
