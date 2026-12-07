import { GoogleGenAI } from "@google/genai";
import { getManilaDateStamp } from "@/lib/jobs/cache";

export const DEFAULT_JOB_DISCOVERY_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_CATEGORY_TIMEOUT_MS = 45000;
export const GEMINI_SOURCE_SLUG = "gemini-ph-search";
export const GEMINI_SOURCE_NAME = "Gemini PH Daily Curated";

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

export interface GeminiDiscoveryGenerateParams {
  model: string;
  contents: string;
  config: {
    systemInstruction: string;
    responseMimeType: string;
    temperature: number;
  };
}

export interface GeminiDiscoveryResponse {
  text?: string | null;
}

export interface GeminiSearchClient {
  models: {
    generateContent: (
      params: GeminiDiscoveryGenerateParams
    ) => Promise<GeminiDiscoveryResponse>;
  };
}

export interface CategoryDiscoveryOutcome {
  categoryId: string;
  label: string;
  ok: boolean;
  rawCount: number;
  validUrlCount: number;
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
    "You are workslop's Philippine Early-Career Job Discovery Curator.",
    "Your task is to return a structured daily batch of realistic, high-relevance early-career job listings in the Philippines tailored for students, OJT/interns, fresh graduates, and entry-level applicants (0–2 years experience).",
    "",
    "STRICT QUALITY & URL RULES:",
    "1. STRICTLY EXCLUDE senior, lead, staff, principal, manager, director, executive, mid-level, or roles requiring 3+ years of experience.",
    "2. Every listing MUST be based in the Philippines (Metro Manila: BGC, Makati, Ortigas, Quezon City, Alabang; Cebu IT Park; Davao; Clark; Iloilo; or Remote Philippines).",
    "3. APPLY URL RULE (NO 404s): NEVER invent fake deep numeric job IDs (e.g. do NOT invent /job/98765432). Instead, set applyUrl to either:",
    "   - A real JobStreet PH search URL for that exact role (e.g. https://ph.jobstreet.com/frontend-intern-jobs or https://ph.jobstreet.com/junior-data-analyst-jobs), OR",
    "   - A real Kalibrr PH search URL (e.g. https://www.kalibrr.com/home/te/software-engineer-intern), OR",
    "   - A well-known official Philippine company careers portal homepage (e.g. https://careers.maya.ph, https://www.gcash.com/careers, https://careers.globe.com.ph).",
    "4. Use realistic Philippine monthly PHP salary ranges (e.g., 10000–22000 for internships/OJT, 25000–55000 for fresh graduates/junior roles), or null if typically undisclosed.",
    "5. Use well-known, real Philippine employers or realistic PH tech/startup/BPO companies across diverse industries; avoid duplicating companies within the same batch.",
    "",
    "OUTPUT FORMAT:",
    "- Respond with ONLY a valid JSON object matching this exact schema:",
    "{",
    '  "jobs": [',
    "    {",
    '      "title": "string (clear early-career job title)",',
    '      "company": "string (employer name in the Philippines)",',
    '      "location": "string (e.g. BGC, Taguig, Metro Manila | Cebu IT Park, Cebu City | Remote (Philippines))",',
    '      "countryCode": "PH",',
    '      "workMode": "onsite | hybrid | remote",',
    '      "employmentType": "internship | ojt | full_time | part_time | contract",',
    '      "experienceLevel": "intern | ojt | fresh_grad | entry_level | junior",',
    '      "salaryMin": "integer monthly PHP amount or null",',
    '      "salaryMax": "integer monthly PHP amount or null",',
    '      "currency": "PHP",',
    '      "requiredSkills": ["4 to 7 concrete, searchable skill names"],',
    '      "niceToHaveSkills": ["2 to 4 bonus skills"],',
    '      "description": "2 to 4 concise plain-text sentences covering responsibilities, tools, and early-career qualifications.",',
    '      "applyUrl": "https://... (working PH job-board search URL or official careers page)",',
    '      "postedAt": "YYYY-MM-DD (within the last 7 days)"',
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
    `Daily curation date (Asia/Manila): ${todayPht}.`,
    `Generate ${category.targetCount} diverse, realistic early-career Philippine job listings with postedAt dates between ${windowStartPht} and ${todayPht}.`,
    "",
    `TARGET CATEGORY: ${category.label}`,
    `FOCUS ROLES: ${category.searchFocus}`,
    `EXAMPLE TITLES: ${category.roleExamples}`,
    "",
    "DIVERSITY & QUALITY REQUIREMENTS:",
    "- Include a balanced mix of Internships, OJTs, and Fresh Grad / Entry-Level full-time roles.",
    "- Include a mix of Remote (Philippines), Hybrid, and On-site roles across Metro Manila, Cebu, Davao, and Clark.",
    "- Every company in this category batch must be distinct.",
    "- Every applyUrl must be a valid https:// PH job-board search URL (JobStreet PH / Kalibrr) or real official careers page (no fake job IDs).",
    "- Return ONLY the valid JSON object.",
  ].join("\n");
}

export function extractJsonPayloadFromText(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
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
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      }),
      timeoutMs
    );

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
      const titleCompanyKey = `${String(job.title ?? "").trim().toLowerCase()}|${String(job.company ?? "").trim().toLowerCase()}`;
      if (titleCompanyKey && seenKeys.has(titleCompanyKey)) {
        continue;
      }
      if (titleCompanyKey) {
        seenKeys.add(titleCompanyKey);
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
      ? outcomes.find((o) => o.error)?.error ?? "All Gemini discovery calls failed."
      : allJobs.length === 0
        ? "Gemini discovery returned no valid job listings."
        : undefined,
  };
}
