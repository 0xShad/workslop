import { describe, expect, it } from "vitest";
import {
  acquireDailySyncLock,
  computeJobCategoryCounts,
  getCachedActiveJobs,
  getCachedDailyJobMetrics,
  getLastDailySyncDate,
  getManilaDateStamp,
  invalidateDailyJobCaches,
  REDIS_KEYS,
  releaseDailySyncLock,
  setCachedActiveJobs,
  setLastDailySyncDate,
  type RedisLike,
} from "@/lib/jobs/cache";
import type { JobListingRecord } from "@/lib/jobs/schemas";

function createMemoryRedis(): RedisLike & { store: Map<string, unknown> } {
  const store = new Map<string, unknown>();
  return {
    store,
    async get<T>(key: string): Promise<T | null> {
      return (store.get(key) as T | undefined) ?? null;
    },
    async set(
      key: string,
      value: unknown,
      opts?: { ex?: number; nx?: boolean }
    ): Promise<unknown> {
      if (opts?.nx && store.has(key)) {
        return null;
      }
      store.set(key, value);
      return "OK";
    },
    async del(...keys: string[]): Promise<number> {
      let deleted = 0;
      for (const k of keys) {
        if (store.delete(k)) deleted += 1;
      }
      return deleted;
    },
  };
}

const SAMPLE_JOB: JobListingRecord = {
  id: "11111111-1111-4111-8111-111111111111",
  source_id: "22222222-2222-4222-8222-222222222222",
  source_name: "Gemini PH Daily Search",
  source_slug: "gemini-ph-search",
  external_id: "ext-1",
  title: "Frontend Engineering Intern",
  company: "Maya PH",
  location: "Remote (Philippines)",
  country_code: "PH",
  work_mode: "remote",
  employment_type: "internship",
  salary_min: 15000,
  salary_max: 20000,
  currency: "PHP",
  required_skills: ["React", "TypeScript"],
  nice_to_have_skills: ["Figma"],
  description: "Build React web interfaces.",
  apply_url: "https://ph.jobstreet.com/job/1",
  posted_at: "2026-12-07T00:00:00.000Z",
  is_active: true,
  created_at: "2026-12-07T00:00:00.000Z",
};

describe("jobs Redis cache layer", () => {
  it("formats Asia/Manila date stamps accurately across UTC midnight", () => {
    // 2026-12-06T16:30:00Z is 2026-12-07 00:30:00 PHT
    expect(getManilaDateStamp(new Date("2026-12-06T16:30:00.000Z"))).toBe(
      "2026-12-07"
    );
  });

  it("caches and invalidates active jobs and dashboard metrics together", async () => {
    const redis = createMemoryRedis();

    expect(await getCachedActiveJobs(redis)).toBeNull();
    expect(await getCachedDailyJobMetrics(redis)).toBeNull();

    const ok = await setCachedActiveJobs([SAMPLE_JOB], redis);
    expect(ok).toBe(true);

    const jobs = await getCachedActiveJobs(redis);
    expect(jobs).toHaveLength(1);
    expect(jobs?.[0]?.title).toBe("Frontend Engineering Intern");

    const metrics = await getCachedDailyJobMetrics(redis);
    expect(metrics?.totalActiveJobs).toBe(1);
    expect(metrics?.categoryCounts.technology).toBe(1);
    expect(metrics?.categoryCounts.remote).toBe(1);

    await invalidateDailyJobCaches(redis);
    expect(redis.store.has(REDIS_KEYS.dailyActiveJobs)).toBe(false);
    expect(redis.store.has(REDIS_KEYS.dailyMetrics)).toBe(false);
  });

  it("enforces single-flight daily sync lock and tracks last run date", async () => {
    const redis = createMemoryRedis();

    expect(await acquireDailySyncLock(redis)).toBe(true);
    expect(await acquireDailySyncLock(redis)).toBe(false);

    await releaseDailySyncLock(redis);
    expect(await acquireDailySyncLock(redis)).toBe(true);

    await setLastDailySyncDate("2026-12-07", redis);
    expect(await getLastDailySyncDate(redis)).toBe("2026-12-07");
  });

  it("computes category counts accurately", () => {
    const counts = computeJobCategoryCounts([SAMPLE_JOB]);
    expect(counts.technology).toBe(1);
    expect(counts.remote).toBe(1);
    expect(counts.marketing).toBe(0);
  });
});
