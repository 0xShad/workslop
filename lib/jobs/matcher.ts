import type { ExperienceRecord, ProfileRecord } from "@/lib/profile/schemas";
import type { JobListingRecord, JobMatchBreakdown } from "@/lib/jobs/schemas";

const SKILL_ALIASES: Record<string, string> = {
  ts: "typescript",
  typescript: "typescript",
  js: "javascript",
  javascript: "javascript",
  ecmascript: "javascript",
  "react.js": "react",
  reactjs: "react",
  react: "react",
  "next.js": "nextjs",
  nextjs: "nextjs",
  "node.js": "nodejs",
  nodejs: "nodejs",
  node: "nodejs",
  postgres: "postgresql",
  postgresql: "postgresql",
  psql: "postgresql",
  tailwind: "tailwindcss",
  tailwindcss: "tailwindcss",
  "tailwind css": "tailwindcss",
  html5: "html",
  html: "html",
  css3: "css",
  css: "css",
  py: "python",
  python3: "python",
  python: "python",
  rest: "rest apis",
  restful: "rest apis",
  "rest api": "rest apis",
  "rest apis": "rest apis",
  "restful apis": "rest apis",
  "react-native": "react native",
  "react native": "react native",
  "ui/ux": "ui design",
  "ui / ux": "ui design",
  "ui design": "ui design",
  "ux design": "ui design",
  "ci/cd": "ci/cd",
  cicd: "ci/cd",
  "ms excel": "excel",
  "microsoft excel": "excel",
  excel: "excel",
  "power-bi": "power bi",
  powerbi: "power bi",
  "power bi": "power bi",
  "c#": "csharp",
  csharp: "csharp",
  "c++": "cpp",
  cpp: "cpp",
  golang: "go",
  go: "go",
  k8s: "kubernetes",
  kubernetes: "kubernetes",
  "amazon web services": "aws",
  aws: "aws",
  "google cloud": "gcp",
  gcp: "gcp",
};

const METRO_MANILA_TOKENS = new Set([
  "manila",
  "metro manila",
  "ncr",
  "makati",
  "bgc",
  "taguig",
  "ortigas",
  "pasig",
  "quezon city",
  "qc",
  "mandaluyong",
  "pasay",
  "paranaque",
  "alabang",
  "muntinlupa",
  "san juan",
  "marikina",
  "caloocan",
]);

const ROLE_STOP_WORDS = new Set([
  "intern",
  "internship",
  "ojt",
  "junior",
  "jr",
  "associate",
  "fresh",
  "grad",
  "graduate",
  "entry",
  "level",
  "trainee",
  "and",
  "the",
  "for",
  "of",
  "in",
  "at",
  "ph",
  "philippines",
]);

export function normalizeSkillKey(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  if (!cleaned) return "";
  return SKILL_ALIASES[cleaned] ?? cleaned;
}

export function extractUserSkillKeys(
  profile: Pick<ProfileRecord, "skills">,
  experiences: ReadonlyArray<Pick<ExperienceRecord, "skills_used">> = []
): Set<string> {
  const keys = new Set<string>();

  for (const skill of profile.skills ?? []) {
    const normalized = normalizeSkillKey(skill);
    if (normalized) keys.add(normalized);
  }

  for (const exp of experiences) {
    for (const skill of exp.skills_used ?? []) {
      const normalized = normalizeSkillKey(skill);
      if (normalized) keys.add(normalized);
    }
  }

  return keys;
}

function tokenizeRole(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#/]+/g, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !ROLE_STOP_WORDS.has(token));
}

function scoreCareerStageFit(
  careerStage: ProfileRecord["career_stage"],
  employmentType: JobListingRecord["employment_type"]
): { points: number; reason: string | null } {
  if (!careerStage) {
    return { points: 4, reason: null };
  }

  if (careerStage === "student_intern") {
    if (employmentType === "internship" || employmentType === "ojt") {
      return {
        points: 8,
        reason: "Built for your Student / Intern career stage",
      };
    }
    if (employmentType === "part_time") {
      return {
        points: 6,
        reason: "Flexible part-time fit for a Student / Intern",
      };
    }
    return { points: 3, reason: null };
  }

  if (careerStage === "fresh_grad") {
    if (employmentType === "full_time") {
      return {
        points: 8,
        reason: "Aligned with your Fresh Graduate career stage",
      };
    }
    if (employmentType === "internship" || employmentType === "contract") {
      return { points: 6, reason: null };
    }
    return { points: 4, reason: null };
  }

  // early_career
  if (
    employmentType === "full_time" ||
    employmentType === "contract" ||
    employmentType === "part_time"
  ) {
    return {
      points: 8,
      reason: "Aligned with your Early-Career stage",
    };
  }
  return { points: 2, reason: null };
}

function scoreTargetRoleFit(
  targetRoles: ReadonlyArray<string>,
  jobTitle: string
): { points: number; matchedRole: string | null } {
  if (!targetRoles || targetRoles.length === 0) {
    return { points: 3, matchedRole: null };
  }

  const titleLower = jobTitle.toLowerCase();
  const titleTokens = new Set(tokenizeRole(jobTitle));

  let bestScore = 0;
  let bestRole: string | null = null;

  for (const role of targetRoles) {
    const trimmed = role.trim();
    if (!trimmed) continue;

    if (titleLower.includes(trimmed.toLowerCase())) {
      return { points: 7, matchedRole: trimmed };
    }

    const roleTokens = tokenizeRole(trimmed);
    if (roleTokens.length === 0) continue;

    let overlap = 0;
    for (const token of roleTokens) {
      if (titleTokens.has(token)) {
        overlap += 1;
      }
    }

    if (overlap > 0) {
      const ratio = overlap / roleTokens.length;
      const pts = Math.round(Math.min(7, 3 + ratio * 4));
      if (pts > bestScore) {
        bestScore = pts;
        bestRole = trimmed;
      }
    }
  }

  return { points: bestScore, matchedRole: bestRole };
}

function isMetroManila(locationLower: string): boolean {
  for (const token of METRO_MANILA_TOKENS) {
    if (locationLower.includes(token)) return true;
  }
  return false;
}

function scoreLocationFit(
  profileLocation: string,
  jobLocation: string,
  workMode: JobListingRecord["work_mode"],
  countryCode: string
): { points: number; reason: string | null } {
  if (workMode === "remote") {
    return {
      points: 10,
      reason: "Remote-friendly role — accessible from anywhere in PH",
    };
  }

  const userLoc = (profileLocation ?? "").trim().toLowerCase();
  const jobLoc = (jobLocation ?? "").trim().toLowerCase();

  if (!userLoc) {
    return { points: 5, reason: null };
  }

  if (isMetroManila(userLoc) && isMetroManila(jobLoc)) {
    return {
      points: 10,
      reason: `Located in Metro Manila (${jobLocation})`,
    };
  }

  const userParts = userLoc
    .split(/[,\-/]+/)
    .map((part) => part.trim())
    .filter((part) => part.length >= 3 && part !== "philippines");

  for (const part of userParts) {
    if (jobLoc.includes(part)) {
      return {
        points: 10,
        reason: `Matches your location (${jobLocation})`,
      };
    }
  }

  if (
    countryCode.toUpperCase() === "PH" &&
    (userLoc.includes("philippines") || userLoc.includes("ph"))
  ) {
    return {
      points: workMode === "hybrid" ? 6 : 4,
      reason: null,
    };
  }

  return {
    points: workMode === "hybrid" ? 5 : 3,
    reason: null,
  };
}

/**
 * Pure, deterministic, explainable job-to-profile matching engine.
 * Grounded strictly in the user's real profile skills, experiences, target roles,
 * career stage, and location — never fabricates or inflates skills.
 */
export function matchJobToProfile(
  job: Pick<
    JobListingRecord,
    | "title"
    | "location"
    | "country_code"
    | "work_mode"
    | "employment_type"
    | "required_skills"
    | "nice_to_have_skills"
  >,
  profile: Pick<
    ProfileRecord,
    "career_stage" | "location" | "target_roles" | "skills"
  >,
  experiences: ReadonlyArray<Pick<ExperienceRecord, "skills_used">> = []
): JobMatchBreakdown {
  const userSkillKeys = extractUserSkillKeys(profile, experiences);

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const seenRequired = new Set<string>();

  for (const skill of job.required_skills ?? []) {
    const key = normalizeSkillKey(skill);
    if (!key || seenRequired.has(key)) continue;
    seenRequired.add(key);

    if (userSkillKeys.has(key)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const matchedNiceToHave: string[] = [];
  const seenNice = new Set<string>();
  let totalUniqueNice = 0;

  for (const skill of job.nice_to_have_skills ?? []) {
    const key = normalizeSkillKey(skill);
    if (!key || seenNice.has(key)) continue;
    seenNice.add(key);
    totalUniqueNice += 1;

    if (userSkillKeys.has(key)) {
      matchedNiceToHave.push(skill);
    }
  }

  const totalUniqueRequired = matchedSkills.length + missingSkills.length;

  // 1. Required skills (up to 60 pts)
  const requiredPoints =
    totalUniqueRequired > 0
      ? (matchedSkills.length / totalUniqueRequired) * 60
      : userSkillKeys.size > 0
        ? 30
        : 15;

  // 2. Nice-to-have skills (up to 15 pts)
  const nicePoints =
    totalUniqueNice > 0
      ? (matchedNiceToHave.length / totalUniqueNice) * 15
      : 7;

  // 3. Career stage & target role alignment (up to 15 pts)
  const stageFit = scoreCareerStageFit(profile.career_stage, job.employment_type);
  const roleFit = scoreTargetRoleFit(profile.target_roles ?? [], job.title);

  // 4. Location & remote fit (up to 10 pts)
  const locationFit = scoreLocationFit(
    profile.location,
    job.location,
    job.work_mode,
    job.country_code
  );

  const rawScore =
    requiredPoints + nicePoints + stageFit.points + roleFit.points + locationFit.points;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  // Build transparent, human-readable reasons
  const reasons: string[] = [];

  if (userSkillKeys.size === 0) {
    reasons.push(
      "Add your real skills in Profile to unlock personalized skill matching"
    );
  } else if (totalUniqueRequired > 0) {
    if (matchedSkills.length > 0) {
      const preview = matchedSkills.slice(0, 3).join(", ");
      const more = matchedSkills.length > 3 ? ` +${matchedSkills.length - 3} more` : "";
      reasons.push(
        `Matches ${matchedSkills.length} of ${totalUniqueRequired} required skills (${preview}${more})`
      );
    } else {
      reasons.push(
        `0 of ${totalUniqueRequired} required skills matched yet — good stretch role to grow into`
      );
    }
  }

  if (matchedNiceToHave.length > 0) {
    const label = matchedNiceToHave.length === 1 ? "skill" : "skills";
    reasons.push(
      `Bonus match on nice-to-have ${label}: ${matchedNiceToHave.slice(0, 3).join(", ")}`
    );
  }

  if (roleFit.matchedRole) {
    reasons.push(`Aligns with your target role: ${roleFit.matchedRole}`);
  }

  if (stageFit.reason) {
    reasons.push(stageFit.reason);
  }

  if (locationFit.reason) {
    reasons.push(locationFit.reason);
  }

  return {
    score,
    matchedSkills,
    missingSkills,
    matchedNiceToHave,
    reasons: reasons.slice(0, 4),
  };
}
