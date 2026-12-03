"use client";

import { MotionConfig } from "motion/react";
import { Navbar } from "./navbar";
import { Hero } from "./hero";
import { ProductPreview } from "./product-preview";
import { ReviewArc } from "./review-arc";
import { FeaturesGrid } from "./features-grid";
import { HowItWorks } from "./how-it-works";
import { FooterCta } from "./footer-cta";
import { SmoothScroll } from "./smooth-scroll";
import { RoleTickerBand } from "./role-ticker-band";

export function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-full flex-1 flex-col overflow-x-clip bg-[var(--surface-cream)] text-[var(--ink-primary)]">
        <SmoothScroll />
        <Navbar />
        <main className="flex-1">
          <Hero />
          <div className="py-4 sm:py-6">
            <RoleTickerBand />
            <ProductPreview />
            <ReviewArc />
            <FeaturesGrid />
            <HowItWorks />
          </div>
        </main>
        <FooterCta />
      </div>
    </MotionConfig>
  );
}
