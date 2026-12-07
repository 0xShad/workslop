import { Redis } from "@upstash/redis";
import type { JobListingRecord } from "@/lib/jobs/schemas";

export const REDIS_KEYS = {
  dailyActiveJobs: "workslop:jobs:daily:active",
  dailyMetrics: "workslop:jobs:daily:metrics",
  syncLock: "workslop:jobs:sync:lock",
  syncLastRun: "workslop:jobs:sync:last_run",
} as const;

/** 26h safety TTL so cache survives slightly past midnight PHT until the next daily sync rewrites it. */
export const DAILY_CACHE_TTL_SECONDS = 26 * 60 * 60;
export const SYNC_LOCK_TTL_SECONDS = 120;

export interface JobCategoryCounts {
  technology: number;
  design: number;
  marketing: number;
  business: number;
  data: number;
  support: number;
  remote: number;
}

export interface CachedDailyJobMetrics {
  totalActiveJobs: number;
  categoryCounts: JobCategoryCounts;
  cachedAt: string;
}

export interface RedisLike {
  get<T>(key: string): Promise<T | null>;
  set(
    key: string,
    value: unknown,
    opts?: { ex?: number; nx?: boolean }
  ): Promise<unknown>;
  del(...keys: string[]): Promise<number>;
}

let cachedClient: Redis | null | undefined;

export function getRedisClient(): Redis | null {
  if (cachedClient !== undefined) {
    return cachedClient;
  }

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) {
    cachedClient = null;
    return null;
  }

  cachedClient = new Redis({ url, token });
  return cachedClient;
}

export function isRedisConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

/** Returns YYYY-MM-DD in Asia/Manila (PHT, UTC+8). */
export function getManilaDateStamp(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function computeJobCategoryCounts(
  rows: ReadonlyArray<
    Pick<
      JobListingRecord,
      "title" | "work_mode" | "required_skills" | "description"
    >
  >
): JobCategoryCounts {
  const counts: JobCategoryCounts = {
    technology: 0,
    design: 0,
    marketing: 0,
    business: 0,
    data: 0,
    support: 0,
    remote: 0,
  };

  for (const row of rows) {
    const haystack = `${row.title} ${(row.required_skills ?? []).join(" ")} ${row.description ?? ""}`.toLowerCase();

    if (
      /engineer|developer|frontend|backend|full[- ]?stack|react|node|mobile|qa|devops|software|python|typescript/.test(
        haystack
      )
    ) {
      counts.technology += 1;
    }
    if (/design|ui\/?ux|figma|product design|graphic/.test(haystack)) {
      counts.design += 1;
    }
    if (/marketing|content|social media|growth|seo|brand/.test(haystack)) {
      counts.marketing += 1;
    }
    if (/business|operations|finance|hr|account|sales|analyst/.test(haystack)) {
      counts.business += 1;
    }
    if (
      /data|analytics|sql|bi|tableau|power bi|machine learning/.test(haystack)
    ) {
      counts.data += 1;
    }
    if (/support|customer|care|success|service/.test(haystack)) {
      counts.support += 1;
    }
    if (row.work_mode === "remote") {
      counts.remote += 1;
    }
  }

  return counts;
}

export async function getCachedActiveJobs(
  client: RedisLike | null = getRedisClient()
): Promise<JobListingRecord[] | null> {
  if (!client) return null;
  try {
    const cached = await client.get<JobListingRecord[]>(
      REDIS_KEYS.dailyActiveJobs
    );
    if (!Array.isArray(cached)) return null;
    return cached;
  } catch {
    return null;
  }
}

export async function setCachedActiveJobs(
  listings: ReadonlyArray<JobListingRecord>,
  client: RedisLike | null = getRedisClient()
): Promise<boolean> {
  if (!client) return false;
  try {
    const metrics: CachedDailyJobMetrics = {
      totalActiveJobs: listings.length,
      categoryCounts: computeJobCategoryCounts(listings),
      cachedAt: new Date().toISOString(),
    };

    await Promise.all([
      client.set(REDIS_KEYS.dailyActiveJobs, listings, {
        ex: DAILY_CACHE_TTL_SECONDS,
      }),
      client.set(REDIS_KEYS.dailyMetrics, metrics, {
        ex: DAILY_CACHE_TTL_SECONDS,
      }),
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function getCachedDailyJobMetrics(
  client: RedisLike | null = getRedisClient()
): Promise<CachedDailyJobMetrics | null> {
  if (!client) return null;
  try {
    const cached = await client.get<CachedDailyJobMetrics>(
      REDIS_KEYS.dailyMetrics
    );
    if (
      !cached ||
      typeof cached.totalActiveJobs !== "number" ||
      !cached.categoryCounts
    ) {
      return null;
    }
    return cached;
  } catch {
    return null;
  }
}

export async function invalidateDailyJobCaches(
  client: RedisLike | null = getRedisClient()
): Promise<void> {
  if (!client) return;
  try {
    await client.del(REDIS_KEYS.dailyActiveJobs, REDIS_KEYS.dailyMetrics);
  } catch {
    // Non-fatal: cache will naturally expire or be overwritten.
  }
}

export async function acquireDailySyncLock(
  client: RedisLike | null = getRedisClient()
): Promise<boolean> {
  if (!client) return true;
  try {
    const result = await client.set(
      REDIS_KEYS.syncLock,
      new Date().toISOString(),
      { ex: SYNC_LOCK_TTL_SECONDS, nx: true }
    );
    return result === "OK" || result === true;
  } catch {
    // Allow sync to proceed if Redis is momentarily unreachable.
    return true;
  }
}

export async function releaseDailySyncLock(
  client: RedisLike | null = getRedisClient()
): Promise<void> {
  if (!client) return;
  try {
    await client.del(REDIS_KEYS.syncLock);
  } catch {
    // Lock has a short TTL and will expire automatically.
  }
}

export async function getLastDailySyncDate(
  client: RedisLike | null = getRedisClient()
): Promise<string | null> {
  if (!client) return null;
  try {
    const val = await client.get<string>(REDIS_KEYS.syncLastRun);
    return typeof val === "string" && val.trim().length > 0 ? val.trim() : null;
  } catch {
    return null;
  }
}

export async function setLastDailySyncDate(
  dateStamp: string = getManilaDateStamp(),
  client: RedisLike | null = getRedisClient()
): Promise<void> {
  if (!client) return;
  try {
    await client.set(REDIS_KEYS.syncLastRun, dateStamp, {
      ex: DAILY_CACHE_TTL_SECONDS,
    });
  } catch {
    // Non-fatal.
  }
}
