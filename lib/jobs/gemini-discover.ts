import { GoogleGenAI } from "@google/genai";
import { getManilaDateStamp } from "@/lib/jobs/cache";

export const DEFAULT_JOB_DISCOVERY_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_CATEGORY_TIMEOUT_MS = 45000;
export const GEMINI_SOURCE_SLUG = "gemini-ph-search";
export const GEMINI_SOURCE_NAME = "Gemini PH Daily Search";

export interface JobDiscoveryCategory {
  id: string;
  label: string;
  targetCount: number;
  searchFocus: string;
  roleExamples: string;
}

export const PH_JOB_DISCOVERY_CATEGORIES: ReadonlyArray<JobDiscoveryCategory> = [
  {
    id: "tech-engineering",
    label: "Software, Web, Mobile & IT",
    targetCount: 12,
    searchFocus:
      "Software Engineer, Frontend Developer, Backend Developer, Full-Stack Developer, Mobile Developer, Web Developer, and IT Support roles",
    roleExamples:
      "Frontend Intern, Junior Full-Stack Developer, Backend OJT, React/TypeScript Fresh Grad, Junior Software Engineer, IT Support Intern",
  },
  {
    id: "data-qa-design",
    label: "Data, QA, DevOps & UI/UX Design",
    targetCount: 12,
    searchFocus:
      "Data Analyst, Business Intelligence, QA / Software Testing, DevOps / Cloud, and UI/UX or Product Design roles",
    roleExamples:
      "Junior Data Analyst, QA Automation OJT, UI/UX Design Intern, Product Design Fresh Grad, Cloud/DevOps Intern, Associate Business Analyst",
  },
  {
    id: "business-marketing-ops",
    label: "Marketing, Business, Finance & Support",
    targetCount: 12,
    searchFocus:
      "Digital Marketing, Social Media, Content/Copywriting, Finance/Accounting, HR/Recruitment, Operations, and Customer/Tech Support roles",
    roleExamples:
      "Digital Marketing Intern, Social Media OJT, Junior Accountant Fresh Grad, HR Recruitment Associate, Customer Success Fresh Grad, Operations Trainee",
  },
];

export interface GeminiSearchGenerateParams {
  model: string;
  contents: string;
  config: {
    systemInstruction: string;
    tools: Array<{ googleSearch: Record<string, never> }>;
    temperature: number;
  };
}

export interface GeminiSearchResponse {
  text?: string | null;
  candidates?: Array<{
    groundingMetadata?: {
      groundingChunks?: Array<{
        web?: {
          uri?: string;
          title?: string;
        };
      }>;
    };
  }>;
}

export interface GeminiSearchClient {
  models: {
    generateContent: (
      params: GeminiSearchGenerateParams
    ) => Promise<GeminiSearchResponse>;
  };
}

export interface CategoryDiscoveryOutcome {
  categoryId: string;
  label: string;
  ok: boolean;
  rawCount: number;
  validUrlCount: number;
  groundingSourceCount: number;
  error?: string;
}

export interface DiscoverPhJobsResult {
  ok: boolean;
  jobs: Record<string, unknown>[];
  categories: CategoryDiscoveryOutcome[];
  error?: string;
}

export interface DiscoverPhJobsOptions {
  apiKey?: string;
  client?: GeminiSearchClient;
  model?: string;
  timeoutMs?: number;
  now?: Date;
  categories?: ReadonlyArray<JobDiscoveryCategory>;
}

const BLOCKED_PLACEHOLDER_HOSTS = new Set([
  "example.com",
  "www.example.com",
  "example.org",
  "example.net",
  "localhost",
  "127.0.0.1",
  "company.com",
  "www.company.com",
  "placeholder.com",
  "yourcompany.com",
]);

export function isValidDiscoveredApplyUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (!host.includes(".")) return false;
    if (BLOCKED_PLACEHOLDER_HOSTS.has(host)) return false;
    if (/placeholder|example\.com/i.test(trimmed)) return false;
    return true;
  } catch {
    return false;
  }
}

export function buildJobDiscoverySystemInstruction(): string {
  return [
    "You are workslop's Philippine Early-Career Job Discovery Investigator.",
    "Your job is to use Google Search to find REAL, CURRENTLY OPEN, RECENTLY POSTED job listings in the Philippines for students, OJT/interns, fresh graduates, and entry-level applicants (0–2 years experience).",
    "",
    "STRICT ANTI-HALLUCINATION RULES:",
    "1. NEVER invent, guess, or fabricate companies, job titles, salaries, or URLs.",
    "2. Every single job you return MUST come directly from your Google Search results.",
    "3. Every job MUST include a real, working https:// applyUrl from the search results (JobStreet PH, Kalibrr, LinkedIn PH, Indeed PH, Bossjob, OnlineJobs.ph, or the employer's official careers page). If you cannot confirm a real https:// URL, DO NOT include that job.",
    "4. If salary is NOT explicitly stated in the listing, set salaryMin and salaryMax to null. Never estimate or make up salaries.",
    "5. STRICTLY EXCLUDE senior, lead, staff, principal, manager, director, executive, mid-level, or roles requiring 3+ years of experience.",
    "6. STRICTLY EXCLUDE jobs outside the Philippines unless they explicitly hire remote candidates based in the Philippines.",
    "",
    "OUTPUT FORMAT:",
    "- Respond with ONLY a valid raw JSON object (no markdown fences, no commentary before or after).",
    "- Use this exact JSON schema:",
    "{",
    '  "jobs": [',
    "    {",
    '      "title": "string (exact job title from listing)",',
    '      "company": "string (real hiring company name)",',
    '      "location": "string (e.g. BGC, Taguig, Metro Manila | Cebu City | Remote (Philippines))",',
    '      "countryCode": "PH",',
    '      "workMode": "onsite | hybrid | remote",',
    '      "employmentType": "internship | ojt | full_time | part_time | contract",',
    '      "experienceLevel": "intern | ojt | fresh_grad | entry_level | junior",',
    '      "salaryMin": "integer monthly amount or null",',
    '      "salaryMax": "integer monthly amount or null",',
    '      "currency": "PHP",',
    '      "requiredSkills": ["up to 8 concise skill names mentioned in the listing"],',
    '      "niceToHaveSkills": ["up to 5 optional skills if mentioned, else []"],',
    '      "description": "2 to 4 concise factual plain-text sentences summarizing the role and qualifications.",',
    '      "applyUrl": "https://... (real URL from Google Search)",',
    '      "postedAt": "YYYY-MM-DD (exact or best confirmed posting date from the listing)"',
    "    }",
    "  ]",
    "}",
  ].join("\n");
}

export function buildCategoryDiscoveryPrompt(
  category: JobDiscoveryCategory,
  now: Date = new Date()
): string {
  const todayPht = getManilaDateStamp(now);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const windowStartPht = getManilaDateStamp(sevenDaysAgo);

  return [
    `Today's date in the Philippines (Asia/Manila) is ${todayPht}.`,
    `Search Google for up to ${category.targetCount} REAL, currently open early-career job listings in the Philippines posted between ${windowStartPht} and ${todayPht} (last 7 days; if fewer than ${category.targetCount} are clearly dated within 7 days, include active listings from the last 14 days).`,
    "",
    `TARGET CATEGORY: ${category.label}`,
    `SEARCH FOCUS: ${category.searchFocus}`,
    `EXAMPLE TITLES: ${category.roleExamples}`,
    "",
    "SEARCH SOURCES TO PRIORITIZE:",
    "- JobStreet Philippines (ph.jobstreet.com)",
    "- Kalibrr Philippines (kalibrr.com)",
    "- LinkedIn Jobs Philippines (ph.linkedin.com/jobs)",
    "- Indeed Philippines (ph.indeed.com)",
    "- Bossjob Philippines (bossjob.ph)",
    "- Official company career pages hiring in Metro Manila (Makati, BGC, Ortigas, QC), Cebu, Davao, or Remote Philippines",
    "",
    "REQUIREMENTS:",
    "- Aim for a healthy mix of Internships/OJT and Fresh Graduate/Junior roles.",
    "- Prefer distinct companies so the list is diverse.",
    "- Include ONLY listings with verified real https:// applyUrl links.",
    "- Return ONLY the raw JSON object matching the schema.",
  ].join("\n");
}

export function extractJsonPayloadFromText(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // 1. Strip markdown code fences if the model wrapped the JSON.
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    // 2. Fallback: locate outermost {...} or [...] block in case of prose prefix/suffix.
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
      } catch {
        // continue
      }
    }

    const firstBracket = candidate.indexOf("[");
    const lastBracket = candidate.lastIndexOf("]");
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      try {
        return JSON.parse(candidate.slice(firstBracket, lastBracket + 1));
      } catch {
        return null;
      }
    }

    return null;
  }
}

function extractJobsArray(parsed: unknown): Record<string, unknown>[] {
  if (Array.isArray(parsed)) {
    return parsed.filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object" && !Array.isArray(item)
    );
  }

  if (parsed && typeof parsed === "object" && "jobs" in parsed) {
    const jobs = (parsed as { jobs?: unknown }).jobs;
    if (Array.isArray(jobs)) {
      return jobs.filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === "object" && !Array.isArray(item)
      );
    }
  }

  return [];
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Gemini discovery timed out after ${timeoutMs}ms.`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function discoverCategory(
  client: GeminiSearchClient,
  category: JobDiscoveryCategory,
  model: string,
  timeoutMs: number,
  now: Date
): Promise<{
  outcome: CategoryDiscoveryOutcome;
  jobs: Record<string, unknown>[];
}> {
  const systemInstruction = buildJobDiscoverySystemInstruction();
  const contents = buildCategoryDiscoveryPrompt(category, now);

  try {
    const response = await withTimeout(
      client.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
          temperature: 0.1,
        },
      }),
      timeoutMs
    );

    const groundingChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const groundingSourceCount = groundingChunks.filter((c) =>
      Boolean(c.web?.uri)
    ).length;

    const rawText = response.text ?? "";
    const parsed = extractJsonPayloadFromText(rawText);
    const rawItems = extractJobsArray(parsed);

    const validItems = rawItems.filter((item) =>
      isValidDiscoveredApplyUrl(item.applyUrl)
    );

    return {
      outcome: {
        categoryId: category.id,
        label: category.label,
        ok: true,
        rawCount: rawItems.length,
        validUrlCount: validItems.length,
        groundingSourceCount,
      },
      jobs: validItems,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown Gemini discovery error.";
    return {
      outcome: {
        categoryId: category.id,
        label: category.label,
        ok: false,
        rawCount: 0,
        validUrlCount: 0,
        groundingSourceCount: 0,
        error: message,
      },
      jobs: [],
    };
  }
}

export async function discoverDailyPhJobsWithGemini(
  options: DiscoverPhJobsOptions = {}
): Promise<DiscoverPhJobsResult> {
  const apiKey = (options.apiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
  const client: GeminiSearchClient | null =
    options.client ??
    (apiKey
      ? (new GoogleGenAI({ apiKey }) as unknown as GeminiSearchClient)
      : null);

  if (!client) {
    return {
      ok: false,
      jobs: [],
      categories: [],
      error: "GEMINI_API_KEY is not configured on this server.",
    };
  }

  const model = options.model ?? DEFAULT_JOB_DISCOVERY_MODEL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_CATEGORY_TIMEOUT_MS;
  const now = options.now ?? new Date();
  const categories = options.categories ?? PH_JOB_DISCOVERY_CATEGORIES;

  const settled = await Promise.all(
    categories.map((category) =>
      discoverCategory(client, category, model, timeoutMs, now)
    )
  );

  const outcomes: CategoryDiscoveryOutcome[] = [];
  const allJobs: Record<string, unknown>[] = [];
  const seenKeys = new Set<string>();

  for (const result of settled) {
    outcomes.push(result.outcome);
    for (const job of result.jobs) {
      const urlKey =
        typeof job.applyUrl === "string" ? job.applyUrl.trim().toLowerCase() : "";
      const titleCompanyKey = `${String(job.title ?? "").trim().toLowerCase()}|${String(job.company ?? "").trim().toLowerCase()}`;
      const dedupeKey = urlKey || titleCompanyKey;

      if (dedupeKey && seenKeys.has(dedupeKey)) {
        continue;
      }
      if (dedupeKey) {
        seenKeys.add(dedupeKey);
      }
      allJobs.push(job);
    }
  }

  const anySucceeded = outcomes.some((o) => o.ok);
  return {
    ok: anySucceeded && allJobs.length > 0,
    jobs: allJobs,
    categories: outcomes,
    error: !anySucceeded
      ? outcomes.find((o) => o.error)?.error ?? "All Gemini discovery searches failed."
      : allJobs.length === 0
        ? "Gemini discovery returned no valid grounded job listings."
        : undefined,
  };
}
