import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  normalizedJobListingSchema,
  type JobEmploymentType,
  type JobWorkMode,
  type NormalizedJobListing,
} from "@/lib/jobs/schemas";

export const MAX_INGEST_BATCH_SIZE = 200;
export const DEFAULT_STALE_TTL_DAYS = 14;
export const CURATED_SEED_SOURCE_SLUG = "ph-curated";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const rawIngestJobSchema = z.object({
  externalId: z.string().trim().max(160).optional(),
  title: z.string().trim().min(1, "Job title is required.").max(200),
  company: z.string().trim().min(1, "Company name is required.").max(140),
  location: z.string().trim().max(160).optional(),
  countryCode: z.string().trim().max(8).optional(),
  workMode: z.string().trim().max(60).optional(),
  employmentType: z.string().trim().max(80).optional(),
  experienceLevel: z.string().trim().max(80).optional(),
  salaryMin: z.union([z.number(), z.string(), z.null()]).optional(),
  salaryMax: z.union([z.number(), z.string(), z.null()]).optional(),
  salaryText: z.string().trim().max(160).optional(),
  currency: z.string().trim().max(10).optional(),
  requiredSkills: z.union([z.array(z.string()), z.string()]).optional(),
  niceToHaveSkills: z.union([z.array(z.string()), z.string()]).optional(),
  description: z.string().max(25000).optional(),
  applyUrl: z.string().trim().max(2048).optional(),
  postedAt: z.string().trim().max(80).optional(),
});

export type RawIngestJob = z.infer<typeof rawIngestJobSchema>;

export const jobIngestBatchSchema = z.object({
  sourceSlug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(64)
    .regex(
      SLUG_REGEX,
      "sourceSlug must be lowercase alphanumeric with hyphens (e.g. 'kalibrr-ph')."
    ),
  sourceName: z.string().trim().min(1).max(120).optional(),
  region: z.string().trim().toUpperCase().min(2).max(8).default("PH"),
  staleTtlDays: z
    .number()
    .int()
    .min(1)
    .max(90)
    .default(DEFAULT_STALE_TTL_DAYS),
  deactivateCuratedSeed: z.boolean().default(true),
  jobs: z.array(z.unknown()).min(1).max(MAX_INGEST_BATCH_SIZE),
});

export type JobIngestBatchRequest = z.infer<typeof jobIngestBatchSchema>;

export interface RejectedIngestJob {
  index: number;
  externalId?: string;
  title?: string;
  reason: string;
}

export interface IngestNormalizationResult {
  normalized: NormalizedJobListing[];
  filteredOutCount: number;
  rejected: RejectedIngestJob[];
}

interface SkillMatcherRule {
  canonical: string;
  pattern: RegExp;
}

const SKILL_DICTIONARY: ReadonlyArray<SkillMatcherRule> = [
  { canonical: "TypeScript", pattern: /\btypescript\b/i },
  { canonical: "JavaScript", pattern: /\b(?:javascript|ecmascript)\b/i },
  { canonical: "React", pattern: /\breact(?:\.js|js)?\b(?!\s+native)/i },
  { canonical: "React Native", pattern: /\breact[\s-]+native\b/i },
  { canonical: "Next.js", pattern: /\bnext(?:\.js|js)\b/i },
  { canonical: "Vue.js", pattern: /\bvue(?:\.js|js)?\b/i },
  { canonical: "Angular", pattern: /\bangular\b/i },
  { canonical: "Node.js", pattern: /\bnode(?:\.js|js)\b/i },
  { canonical: "Python", pattern: /\bpython\b/i },
  { canonical: "Java", pattern: /\bjava\b(?!script)/i },
  { canonical: "C#", pattern: /(?:^|[\s,(/])c#(?=$|[\s,)/.;])/i },
  { canonical: "C++", pattern: /(?:^|[\s,(/])c\+\+(?=$|[\s,)/.;])/i },
  { canonical: "PHP", pattern: /\bphp\b(?!\s*\d)/i },
  { canonical: "Laravel", pattern: /\blaravel\b/i },
  { canonical: "Go", pattern: /\bgolang\b/i },
  { canonical: "Flutter", pattern: /\bflutter\b/i },
  { canonical: "Dart", pattern: /\bdart\b/i },
  { canonical: "Swift", pattern: /\bswift\b/i },
  { canonical: "Kotlin", pattern: /\bkotlin\b/i },
  { canonical: "HTML", pattern: /\bhtml5?\b/i },
  { canonical: "CSS", pattern: /\bcss3?\b/i },
  { canonical: "Tailwind CSS", pattern: /\btailwind(?:\s*css)?\b/i },
  { canonical: "SQL", pattern: /\bsql\b/i },
  { canonical: "PostgreSQL", pattern: /\b(?:postgres|postgresql)\b/i },
  { canonical: "MySQL", pattern: /\bmysql\b/i },
  { canonical: "MongoDB", pattern: /\bmongodb\b/i },
  { canonical: "Redis", pattern: /\bredis\b/i },
  { canonical: "Supabase", pattern: /\bsupabase\b/i },
  { canonical: "Firebase", pattern: /\bfirebase\b/i },
  { canonical: "REST APIs", pattern: /\brest(?:ful)?\s*apis?\b/i },
  { canonical: "GraphQL", pattern: /\bgraphql\b/i },
  { canonical: "Git", pattern: /\b(?:git|github|gitlab)\b/i },
  { canonical: "Docker", pattern: /\bdocker\b/i },
  { canonical: "Kubernetes", pattern: /\b(?:kubernetes|k8s)\b/i },
  { canonical: "AWS", pattern: /\b(?:aws|amazon web services)\b/i },
  { canonical: "GCP", pattern: /\b(?:gcp|google cloud)\b/i },
  { canonical: "Azure", pattern: /\bazure\b/i },
  { canonical: "Linux", pattern: /\blinux\b/i },
  { canonical: "CI/CD", pattern: /\bci\s*\/\s*cd\b|\bcicd\b/i },
  { canonical: "Terraform", pattern: /\bterraform\b/i },
  { canonical: "Figma", pattern: /\bfigma\b/i },
  { canonical: "UI Design", pattern: /\bui\s*\/\s*ux\b|\bui\s+design\b|\bux\s+design\b/i },
  { canonical: "Wireframing", pattern: /\bwirefram(?:e|ing)\b/i },
  { canonical: "Prototyping", pattern: /\bprototyp(?:e|ing)\b/i },
  { canonical: "Canva", pattern: /\bcanva\b/i },
  { canonical: "Adobe Photoshop", pattern: /\bphotoshop\b/i },
  { canonical: "Adobe Illustrator", pattern: /\billustrator\b/i },
  { canonical: "Excel", pattern: /\b(?:ms\s+|microsoft\s+)?excel\b/i },
  { canonical: "Power BI", pattern: /\bpower\s*-?\s*bi\b/i },
  { canonical: "Tableau", pattern: /\btableau\b/i },
  { canonical: "Data Visualization", pattern: /\bdata\s+visualization\b/i },
  { canonical: "Pandas", pattern: /\bpandas\b/i },
  { canonical: "Machine Learning", pattern: /\bmachine\s+learning\b/i },
  { canonical: "Software Testing", pattern: /\b(?:software\s+testing|manual\s+testing|qa\s+testing|quality\s+assurance)\b/i },
  { canonical: "Playwright", pattern: /\bplaywright\b/i },
  { canonical: "Cypress", pattern: /\bcypress\b/i },
  { canonical: "Selenium", pattern: /\bselenium\b/i },
  { canonical: "Postman", pattern: /\bpostman\b/i },
  { canonical: "Jira", pattern: /\bjira\b/i },
  { canonical: "Agile", pattern: /\b(?:agile|scrum)\b/i },
  { canonical: "SEO", pattern: /\bseo\b/i },
  { canonical: "Social Media", pattern: /\bsocial\s+media\b/i },
  { canonical: "Digital Marketing", pattern: /\bdigital\s+marketing\b/i },
  { canonical: "Content Writing", pattern: /\b(?:content\s+writing|copywriting)\b/i },
  { canonical: "Customer Support", pattern: /\b(?:customer\s+support|customer\s+service|technical\s+support)\b/i },
  { canonical: "Accounting", pattern: /\b(?:accounting|bookkeeping)\b/i },
  { canonical: "QuickBooks", pattern: /\bquickbooks\b/i },
  { canonical: "SAP", pattern: /\bsap\b/i },
];

const EARLY_CAREER_ALLOW_REGEX =
  /\b(?:intern|internship|ojt|on[- ]the[- ]job|practicum|fresh\s*grad(?:uate)?|new\s*grad|entry[\s-]*level|junior|jr\.?|trainee|apprentice|student|campus|graduate\s+program|management\s+trainee)\b/i;

const SENIOR_TITLE_BLOCK_REGEX =
  /\b(?:senior|sr\.?|lead|staff|principal|manager|director|vp|vice\s+president|head\s+of|chief|cto|ceo|cfo|coo|architect|supervisor|team\s+lead|tech\s+lead|engineering\s+lead|mid[- ]?senior|mid[- ]?level|executive|specialist\s+(?:iii|iv|v))\b/i;

const SENIOR_EXPERIENCE_LEVEL_REGEX =
  /\b(?:senior|lead|staff|principal|manager|director|executive|mid[- ]?senior|experienced)\b/i;

const HIGH_YEARS_REQUIRED_REGEX =
  /\b(?:[4-9]|[1-2]\d)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp|work)\b/i;

const PH_LOCATION_REGEX =
  /\b(?:philippines|ph\b|manila|metro\s+manila|ncr|makati|bgc|taguig|ortigas|pasig|quezon\s+city|mandaluyong|pasay|paranaque|alabang|muntinlupa|cebu|davao|iloilo|clark|pampanga|laguna|cavite|bulacan|baguio|cagayan\s+de\s+oro|bacolod|remote)\b/i;

/**
 * Timing-safe verification for n8n -> workslop webhook authentication.
 * Supports `Authorization: Bearer <secret>` or `x-ingest-secret: <secret>`.
 */
export function verifyIngestSecret(
  headers: Headers,
  expectedSecret: string | undefined
): boolean {
  if (!expectedSecret || expectedSecret.trim().length < 8) {
    return false;
  }

  const authHeader = headers.get("authorization") ?? "";
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const provided =
    bearerMatch?.[1]?.trim() ?? headers.get("x-ingest-secret")?.trim() ?? "";

  if (!provided) {
    return false;
  }

  const providedBuf = Buffer.from(provided, "utf8");
  const expectedBuf = Buffer.from(expectedSecret.trim(), "utf8");

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(providedBuf, expectedBuf);
}

export function formatSourceNameFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) =>
      part.toLowerCase() === "ph"
        ? "PH"
        : part.charAt(0).toUpperCase() + part.slice(1)
    )
    .join(" ");
}

export function stripHtmlToText(input: string): string {
  return input
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<\/(?:p|div|li|ul|ol|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|\u00a0/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : " ";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : " ";
    })
    .replace(/[ \t]+/g, " ")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function inferWorkMode(
  rawWorkMode: string | undefined,
  location: string,
  title: string,
  description: string
): JobWorkMode {
  const direct = (rawWorkMode ?? "").toLowerCase();
  if (/remote|wfh|work\s*from\s*home|anywhere/.test(direct)) return "remote";
  if (/hybrid|flexible/.test(direct)) return "hybrid";
  if (/on[\s-]*site|office|in[\s-]*person/.test(direct)) return "onsite";

  const combined = `${location} ${title}`.toLowerCase();
  if (/\b(?:remote|wfh|work\s*from\s*home)\b/.test(combined)) return "remote";
  if (/\bhybrid\b/.test(combined)) return "hybrid";

  const descSample = description.slice(0, 1200).toLowerCase();
  if (/\b(?:100%\s*remote|fully\s*remote|work\s*from\s*home)\b/.test(descSample)) {
    return "remote";
  }
  if (/\bhybrid\s+(?:work|setup|arrangement|schedule)\b/.test(descSample)) {
    return "hybrid";
  }

  return "onsite";
}

export function inferEmploymentType(
  rawEmploymentType: string | undefined,
  title: string,
  description: string
): JobEmploymentType {
  const direct = (rawEmploymentType ?? "").toLowerCase().replace(/[\s-]+/g, "_");
  if (direct === "ojt" || /ojt|practicum|on_the_job/.test(direct)) return "ojt";
  if (direct === "internship" || /intern/.test(direct)) return "internship";
  if (direct === "part_time" || /part_time|parttime/.test(direct)) return "part_time";
  if (direct === "contract" || /contract|freelance|project|temp/.test(direct)) {
    return "contract";
  }
  if (direct === "full_time" || /full_time|fulltime|permanent|regular/.test(direct)) {
    // Still check if the title explicitly marks it as OJT or Internship
    if (/\b(?:ojt|practicum|on[- ]the[- ]job)\b/i.test(title)) return "ojt";
    if (/\b(?:intern|internship)\b/i.test(title)) return "internship";
    return "full_time";
  }

  if (/\b(?:ojt|practicum|on[- ]the[- ]job)\b/i.test(title)) return "ojt";
  if (/\b(?:intern|internship)\b/i.test(title)) return "internship";
  if (/\bpart[\s-]*time\b/i.test(title)) return "part_time";
  if (/\b(?:contract|freelance|project[\s-]*based)\b/i.test(title)) return "contract";

  const descSample = description.slice(0, 800);
  if (/\b(?:ojt|practicum|required\s+hours)\b/i.test(descSample)) return "ojt";
  if (/\binternship\b/i.test(descSample)) return "internship";

  return "full_time";
}

function parseNumericSalary(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
  }

  const cleaned = value.trim().toLowerCase().replace(/,/g, "");
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(k)?/);
  if (!match) return null;

  const base = Number.parseFloat(match[1]);
  if (!Number.isFinite(base) || base < 0) return null;

  return Math.round(match[2] ? base * 1000 : base);
}

export function parseSalaryRange(raw: {
  salaryMin?: number | string | null;
  salaryMax?: number | string | null;
  salaryText?: string;
  currency?: string;
}): { salaryMin: number | null; salaryMax: number | null; currency: string } {
  let currency = (raw.currency ?? "").trim().toUpperCase();
  let salaryMin = parseNumericSalary(raw.salaryMin);
  let salaryMax = parseNumericSalary(raw.salaryMax);

  if (salaryMin === null && salaryMax === null && raw.salaryText) {
    const text = raw.salaryText;
    if (!currency) {
      if (/\$|usd/i.test(text)) currency = "USD";
      else if (/₱|php|peso/i.test(text)) currency = "PHP";
    }

    const matches = Array.from(text.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(k)?/gi))
      .map((m) => {
        const num = Number.parseFloat(m[1].replace(/,/g, ""));
        if (!Number.isFinite(num)) return null;
        return Math.round(m[2] ? num * 1000 : num);
      })
      .filter((val): val is number => val !== null && val >= 1000);

    if (matches.length >= 2) {
      salaryMin = Math.min(matches[0], matches[1]);
      salaryMax = Math.max(matches[0], matches[1]);
    } else if (matches.length === 1) {
      salaryMin = matches[0];
    }
  }

  if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) {
    [salaryMin, salaryMax] = [salaryMax, salaryMin];
  }

  return {
    salaryMin,
    salaryMax,
    currency: currency && currency.length >= 3 && currency.length <= 6 ? currency : "PHP",
  };
}

function normalizeSkillListInput(input: string[] | string | undefined): string[] {
  if (!input) return [];
  const items = Array.isArray(input) ? input : input.split(/[,;\n|]+/);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of items) {
    const cleaned = item.trim();
    if (!cleaned || cleaned.length > 60) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= 25) break;
  }

  return result;
}

export function extractSkillsFromText(
  title: string,
  description: string,
  maxSkills = 12
): string[] {
  const haystack = `${title}\n${description}`;
  const matched: string[] = [];

  for (const rule of SKILL_DICTIONARY) {
    if (rule.pattern.test(haystack)) {
      matched.push(rule.canonical);
      if (matched.length >= maxSkills) break;
    }
  }

  return matched;
}

export function isEarlyCareerPhJob(raw: {
  title: string;
  location: string;
  countryCode: string;
  experienceLevel?: string;
  description: string;
  employmentType: JobEmploymentType;
}): boolean {
  const country = raw.countryCode.trim().toUpperCase();
  const isPh =
    country === "PH" ||
    PH_LOCATION_REGEX.test(raw.location) ||
    PH_LOCATION_REGEX.test(raw.title);

  if (!isPh) {
    return false;
  }

  if (raw.employmentType === "internship" || raw.employmentType === "ojt") {
    return true;
  }

  if (EARLY_CAREER_ALLOW_REGEX.test(raw.title)) {
    return true;
  }

  if (SENIOR_TITLE_BLOCK_REGEX.test(raw.title)) {
    return false;
  }

  if (
    raw.experienceLevel &&
    SENIOR_EXPERIENCE_LEVEL_REGEX.test(raw.experienceLevel)
  ) {
    return false;
  }

  if (HIGH_YEARS_REQUIRED_REGEX.test(raw.description)) {
    return false;
  }

  return true;
}

function buildDeterministicExternalId(raw: RawIngestJob): string {
  if (raw.externalId && raw.externalId.trim().length > 0) {
    return raw.externalId.trim().slice(0, 160);
  }

  const fingerprint = raw.applyUrl?.trim()
    ? raw.applyUrl.trim().toLowerCase()
    : `${raw.title.toLowerCase()}|${raw.company.toLowerCase()}|${(raw.location ?? "").toLowerCase()}`;

  const hash = createHash("sha256").update(fingerprint).digest("hex").slice(0, 24);
  return `auto-${hash}`;
}

function normalizePostedAt(rawPostedAt: string | undefined): string | undefined {
  if (!rawPostedAt) return undefined;
  const parsed = new Date(rawPostedAt);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

/**
 * Normalizes, filters (early-career PH), and validates a batch of raw n8n job items.
 * Never throws on individual malformed items — returns partial-success results.
 */
export function normalizeIngestBatch(
  rawJobs: ReadonlyArray<unknown>,
  defaultRegion = "PH"
): IngestNormalizationResult {
  const normalized: NormalizedJobListing[] = [];
  const rejected: RejectedIngestJob[] = [];
  const seenExternalIds = new Set<string>();
  let filteredOutCount = 0;

  for (let index = 0; index < rawJobs.length; index += 1) {
    const candidate = rawJobs[index];
    const parsedRaw = rawIngestJobSchema.safeParse(candidate);

    if (!parsedRaw.success) {
      const maybeObj =
        candidate && typeof candidate === "object"
          ? (candidate as Record<string, unknown>)
          : {};
      rejected.push({
        index,
        externalId:
          typeof maybeObj.externalId === "string" ? maybeObj.externalId : undefined,
        title: typeof maybeObj.title === "string" ? maybeObj.title : undefined,
        reason: parsedRaw.error.issues[0]?.message ?? "Invalid job item payload.",
      });
      continue;
    }

    const raw = parsedRaw.data;
    const description = stripHtmlToText(raw.description ?? "").slice(0, 8000);
    const location = (raw.location ?? "").trim() || "Philippines";
    const countryCode = (raw.countryCode ?? defaultRegion ?? "PH")
      .trim()
      .toUpperCase()
      .slice(0, 4);
    const workMode = inferWorkMode(raw.workMode, location, raw.title, description);
    const employmentType = inferEmploymentType(
      raw.employmentType,
      raw.title,
      description
    );

    if (
      !isEarlyCareerPhJob({
        title: raw.title,
        location,
        countryCode,
        experienceLevel: raw.experienceLevel,
        description,
        employmentType,
      })
    ) {
      filteredOutCount += 1;
      continue;
    }

    const externalId = buildDeterministicExternalId(raw);
    if (seenExternalIds.has(externalId)) {
      // Deduplicate within the same batch so Postgres upsert doesn't conflict with itself.
      continue;
    }
    seenExternalIds.add(externalId);

    const { salaryMin, salaryMax, currency } = parseSalaryRange({
      salaryMin: raw.salaryMin,
      salaryMax: raw.salaryMax,
      salaryText: raw.salaryText,
      currency: raw.currency,
    });

    const providedRequired = normalizeSkillListInput(raw.requiredSkills);
    const requiredSkills =
      providedRequired.length > 0
        ? providedRequired
        : extractSkillsFromText(raw.title, description);
    const niceToHaveSkills = normalizeSkillListInput(raw.niceToHaveSkills);

    const validated = normalizedJobListingSchema.safeParse({
      externalId,
      title: raw.title.slice(0, 160),
      company: raw.company.slice(0, 120),
      location: location.slice(0, 140),
      countryCode,
      workMode,
      employmentType,
      salaryMin,
      salaryMax,
      currency,
      requiredSkills,
      niceToHaveSkills,
      description,
      applyUrl: raw.applyUrl ?? "",
      postedAt: normalizePostedAt(raw.postedAt),
    });

    if (!validated.success) {
      rejected.push({
        index,
        externalId,
        title: raw.title,
        reason: validated.error.issues[0]?.message ?? "Failed schema validation.",
      });
      continue;
    }

    normalized.push(validated.data);
  }

  return {
    normalized,
    filteredOutCount,
    rejected,
  };
}
