export const CACHE_TAGS = {
  jobsCatalog: "jobs:catalog",
} as const;

export type UserCacheScope =
  | "profile"
  | "applications"
  | "resumes"
  | "saved-jobs"
  | "ai-sessions";

export function userCacheTag(scope: UserCacheScope, userId: string): string {
  return `${scope}:${userId}`;
}

/**
 * Private client-memory cache lifetime for authenticated Server Component reads.
 * `stale >= 30` is required by Next.js 16 Partial Prefetching so `prefetch={true}`
 * sidebar links can resolve and reuse prefetched private data on navigation.
 */
export const PRIVATE_CACHE_LIFE = {
  stale: 60,
  revalidate: 60,
  expire: 300,
} as const;
