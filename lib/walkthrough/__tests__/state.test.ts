import { describe, expect, it } from "vitest";
import {
  buildUrlWithoutTourParam,
  resolveWalkthroughLaunch,
  TOUR_AUTO_VALUE,
  TOUR_REPLAY_VALUE,
} from "../state";

describe("resolveWalkthroughLaunch", () => {
  it("opens once for a first-time un-onboarded user on /app?tour=1 and strips the query param", () => {
    const decision = resolveWalkthroughLaunch({
      tourParam: TOUR_AUTO_VALUE,
      showFlag: false,
      seenBefore: false,
      onboardingCompleted: false,
      hasHandledLaunch: false,
    });

    expect(decision).toEqual({
      shouldOpen: true,
      shouldStripTourParam: true,
      shouldClearShowFlag: false,
      reason: "first_visit",
    });
  });

  it("does NOT loop when onboardingCompleted flips to true while ?tour=1 is still in the URL", () => {
    const decision = resolveWalkthroughLaunch({
      tourParam: TOUR_AUTO_VALUE,
      showFlag: false,
      seenBefore: true,
      onboardingCompleted: true,
      hasHandledLaunch: true,
    });

    expect(decision).toEqual({
      shouldOpen: false,
      shouldStripTourParam: true,
      shouldClearShowFlag: false,
      reason: "none",
    });
  });

  it("does NOT open for an already-onboarded user landing on /app?tour=1 (e.g. reload, bookmark, or back nav)", () => {
    const decision = resolveWalkthroughLaunch({
      tourParam: TOUR_AUTO_VALUE,
      showFlag: false,
      seenBefore: false,
      onboardingCompleted: true,
      hasHandledLaunch: false,
    });

    expect(decision).toEqual({
      shouldOpen: false,
      shouldStripTourParam: true,
      shouldClearShowFlag: false,
      reason: "none",
    });
  });

  it("does NOT re-open or reset step when searchParams update after the initial launch in the same mount", () => {
    const decision = resolveWalkthroughLaunch({
      tourParam: null,
      showFlag: false,
      seenBefore: false,
      onboardingCompleted: false,
      hasHandledLaunch: true,
    });

    expect(decision).toEqual({
      shouldOpen: false,
      shouldStripTourParam: false,
      shouldClearShowFlag: false,
      reason: "none",
    });
  });

  it("does NOT loop for an un-onboarded user who already saw and dismissed the walkthrough", () => {
    const decision = resolveWalkthroughLaunch({
      tourParam: TOUR_AUTO_VALUE,
      showFlag: false,
      seenBefore: true,
      onboardingCompleted: false,
      hasHandledLaunch: false,
    });

    expect(decision).toEqual({
      shouldOpen: false,
      shouldStripTourParam: true,
      shouldClearShowFlag: false,
      reason: "none",
    });
  });

  it("opens when an onboarded user explicitly replays the tour via Settings (showFlag + tour=replay)", () => {
    const decision = resolveWalkthroughLaunch({
      tourParam: TOUR_REPLAY_VALUE,
      showFlag: true,
      seenBefore: true,
      onboardingCompleted: true,
      hasHandledLaunch: false,
    });

    expect(decision).toEqual({
      shouldOpen: true,
      shouldStripTourParam: true,
      shouldClearShowFlag: true,
      reason: "replay",
    });
  });

  it("opens on ?tour=replay even when localStorage is unavailable (showFlag=false)", () => {
    const decision = resolveWalkthroughLaunch({
      tourParam: TOUR_REPLAY_VALUE,
      showFlag: false,
      seenBefore: true,
      onboardingCompleted: true,
      hasHandledLaunch: false,
    });

    expect(decision).toEqual({
      shouldOpen: true,
      shouldStripTourParam: true,
      shouldClearShowFlag: false,
      reason: "replay",
    });
  });
});

describe("buildUrlWithoutTourParam", () => {
  it("strips tour=1 cleanly to /app", () => {
    const params = new URLSearchParams("tour=1");
    expect(buildUrlWithoutTourParam("/app", params)).toBe("/app");
  });

  it("preserves unrelated query parameters when stripping tour", () => {
    const params = new URLSearchParams("tour=replay&filter=remote");
    expect(buildUrlWithoutTourParam("/app", params)).toBe("/app?filter=remote");
  });
});
