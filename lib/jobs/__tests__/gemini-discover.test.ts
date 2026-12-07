import { describe, expect, it, vi } from "vitest";
import {
  buildCategoryDiscoveryPrompt,
  buildJobDiscoverySystemInstruction,
  discoverDailyPhJobsWithGemini,
  extractJsonPayloadFromText,
  isValidDiscoveredApplyUrl,
  PH_JOB_DISCOVERY_CATEGORIES,
  type GeminiSearchClient,
} from "@/lib/jobs/gemini-discover";

describe("gemini-discover", () => {
  it("validates discovered apply URLs strictly", () => {
    expect(isValidDiscoveredApplyUrl("https://ph.jobstreet.com/job/12345")).toBe(true);
    expect(isValidDiscoveredApplyUrl("https://www.kalibrr.com/c/acme/jobs/1")).toBe(true);
    expect(isValidDiscoveredApplyUrl("http://insecure.example.ph/job/1")).toBe(false);
    expect(isValidDiscoveredApplyUrl("https://example.com/jobs/1")).toBe(false);
    expect(isValidDiscoveredApplyUrl("https://company.com/placeholder")).toBe(false);
    expect(isValidDiscoveredApplyUrl("not-a-url")).toBe(false);
    expect(isValidDiscoveredApplyUrl("")).toBe(false);
    expect(isValidDiscoveredApplyUrl(null)).toBe(false);
  });

  it("extracts raw, fenced, and prose-wrapped JSON payloads", () => {
    expect(extractJsonPayloadFromText('{"jobs":[{"title":"Intern"}]}')).toEqual({
      jobs: [{ title: "Intern" }],
    });

    expect(
      extractJsonPayloadFromText('```json\n{"jobs":[{"title":"OJT"}]}\n```')
    ).toEqual({
      jobs: [{ title: "OJT" }],
    });

    expect(
      extractJsonPayloadFromText('Here are the jobs:\n{"jobs":[{"title":"Junior Dev"}]}\nDone.')
    ).toEqual({
      jobs: [{ title: "Junior Dev" }],
    });
  });

  it("builds a structured PH early-career prompt with PHT dates", () => {
    const system = buildJobDiscoverySystemInstruction();
    expect(system).toContain("STRICT ANTI-HALLUCINATION RULES");
    expect(system).toContain("applyUrl");

    const prompt = buildCategoryDiscoveryPrompt(
      PH_JOB_DISCOVERY_CATEGORIES[0],
      new Date("2026-12-07T00:00:00Z")
    );
    expect(prompt).toContain("2026-12-07");
    expect(prompt).toContain("2026-11-30");
    expect(prompt).toContain("JobStreet Philippines");
  });

  it("runs parallel category searches, drops invalid URLs, deduplicates, and tolerates partial category failure", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({
        text: JSON.stringify({
          jobs: [
            {
              title: "Frontend Engineering Intern",
              company: "Maya PH",
              location: "BGC, Taguig",
              countryCode: "PH",
              workMode: "hybrid",
              employmentType: "internship",
              applyUrl: "https://ph.jobstreet.com/job/101",
            },
            {
              title: "Hallucinated Role",
              company: "Fake Corp",
              applyUrl: "https://example.com/fake",
            },
          ],
        }),
        candidates: [
          {
            groundingMetadata: {
              groundingChunks: [{ web: { uri: "https://ph.jobstreet.com/job/101" } }],
            },
          },
        ],
      })
      .mockRejectedValueOnce(new Error("Transient timeout"))
      .mockResolvedValueOnce({
        text: JSON.stringify({
          jobs: [
            {
              title: "Frontend Engineering Intern",
              company: "Maya PH",
              applyUrl: "https://ph.jobstreet.com/job/101",
            },
            {
              title: "Digital Marketing OJT",
              company: "Manila Digital",
              location: "Makati City",
              countryCode: "PH",
              workMode: "onsite",
              employmentType: "ojt",
              applyUrl: "https://www.kalibrr.com/c/manila-digital/jobs/202",
            },
          ],
        }),
      });

    const mockClient: GeminiSearchClient = {
      models: { generateContent },
    };

    const result = await discoverDailyPhJobsWithGemini({
      client: mockClient,
      now: new Date("2026-12-07T00:00:00Z"),
    });

    expect(result.ok).toBe(true);
    expect(generateContent).toHaveBeenCalledTimes(3);
    expect(result.jobs).toHaveLength(2);
    expect(result.categories[0]?.validUrlCount).toBe(1);
    expect(result.categories[1]?.ok).toBe(false);
    expect(result.categories[2]?.validUrlCount).toBe(2);
  });
});
