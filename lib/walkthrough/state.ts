export const TOUR_SEEN_KEY = "workslop_tour_seen";
export const SHOW_TOUR_KEY = "workslop_show_tour";
export const TOUR_QUERY_PARAM = "tour";
export const TOUR_AUTO_VALUE = "1";
export const TOUR_REPLAY_VALUE = "replay";

export interface WalkthroughLaunchInput {
  tourParam: string | null;
  showFlag: boolean;
  seenBefore: boolean;
  onboardingCompleted: boolean;
  hasHandledLaunch: boolean;
}

export interface WalkthroughLaunchDecision {
  shouldOpen: boolean;
  shouldStripTourParam: boolean;
  shouldClearShowFlag: boolean;
  reason: "replay" | "first_visit" | "none";
}

/**
 * Pure decision function for whether Shadrack's walkthrough should open on `/app`.
 *
 * Prevents post-onboarding walkthrough loops:
 * - Already-onboarded users never auto-open from `?tour=1` (stale URL, refresh, or back nav).
 * - Only an explicit replay (`?tour=replay` or `workslop_show_tour=1`) opens for onboarded users.
 * - Any `tour` query parameter is stripped immediately once handled so `router.refresh()`
 *   after onboarding completion cannot re-trigger the tour.
 */
export function resolveWalkthroughLaunch(
  input: WalkthroughLaunchInput
): WalkthroughLaunchDecision {
  const hasTourParam =
    input.tourParam !== null && input.tourParam.trim().length > 0;
  const isExplicitReplay =
    input.showFlag || input.tourParam === TOUR_REPLAY_VALUE;

  if (isExplicitReplay) {
    return {
      shouldOpen: true,
      shouldStripTourParam: hasTourParam,
      shouldClearShowFlag: input.showFlag,
      reason: "replay",
    };
  }

  if (input.onboardingCompleted) {
    return {
      shouldOpen: false,
      shouldStripTourParam: hasTourParam,
      shouldClearShowFlag: false,
      reason: "none",
    };
  }

  if (input.hasHandledLaunch) {
    return {
      shouldOpen: false,
      shouldStripTourParam: hasTourParam,
      shouldClearShowFlag: false,
      reason: "none",
    };
  }

  if (!input.seenBefore) {
    return {
      shouldOpen: true,
      shouldStripTourParam: hasTourParam,
      shouldClearShowFlag: false,
      reason: "first_visit",
    };
  }

  return {
    shouldOpen: false,
    shouldStripTourParam: hasTourParam,
    shouldClearShowFlag: false,
    reason: "none",
  };
}

/**
 * Returns `pathname` with the `tour` query parameter removed while preserving
 * any unrelated query parameters.
 */
export function buildUrlWithoutTourParam(
  pathname: string,
  searchParams: { toString(): string }
): string {
  const nextParams = new URLSearchParams(searchParams.toString());
  nextParams.delete(TOUR_QUERY_PARAM);
  const query = nextParams.toString();
  return query ? `${pathname}?${query}` : pathname;
}
