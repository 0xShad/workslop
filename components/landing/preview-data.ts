export interface JobMatchItem {
  id: string;
  role: string;
  company: string;
  location: string;
  workType: string;
  stipendOrSalary: string;
  matchScore: number;
  matchedSkills: string[];
  growthSkills: string[];
  reason: string;
}

export interface ResumeSuggestionItem {
  id: string;
  section: string;
  original: string;
  suggested: string;
  rationale: string;
}

export type ApplicationStatus = "Saved" | "Applied" | "Interview" | "Offer";

export interface TrackedApplicationItem {
  id: string;
  role: string;
  company: string;
  location: string;
  status: ApplicationStatus;
  nextStep: string;
}

export const SAMPLE_JOB_MATCHES: JobMatchItem[] = [
  {
    id: "bgc-frontend-ojt",
    role: "Frontend Engineering Intern (OJT)",
    company: "BGC Fintech Studio",
    location: "BGC, Taguig",
    workType: "Hybrid · Internship",
    stipendOrSalary: "PHP 18,000 / mo",
    matchScore: 94,
    matchedSkills: ["React", "TypeScript", "Tailwind CSS", "Git"],
    growthSkills: ["Playwright"],
    reason:
      "Matches your capstone React + TypeScript project and your target internship track.",
  },
  {
    id: "makati-junior-fs",
    role: "Junior Full-Stack Developer",
    company: "Ayala Commerce Labs",
    location: "Makati City",
    workType: "Hybrid · Fresh Grad",
    stipendOrSalary: "PHP 38,000 – 45,000",
    matchScore: 89,
    matchedSkills: ["Next.js", "TypeScript", "PostgreSQL"],
    growthSkills: ["Docker", "Redis"],
    reason:
      "Strong fit for your Next.js & SQL coursework; Redis is listed as a nice-to-have.",
  },
  {
    id: "remote-product-intern",
    role: "Product Engineering Intern",
    company: "Manila Cloud Collective",
    location: "Remote (PH)",
    workType: "Remote · Internship",
    stipendOrSalary: "PHP 15,000 / mo",
    matchScore: 86,
    matchedSkills: ["React", "UI Accessibility", "Figma"],
    growthSkills: ["GraphQL"],
    reason:
      "Aligned with your responsive web projects and student org design work.",
  },
];

export const SAMPLE_RESUME_SUGGESTIONS: ResumeSuggestionItem[] = [
  {
    id: "capstone-bullet",
    section: "Capstone Project · Campus Queue App",
    original:
      "Built a web app for student clinic appointments using React and Postgres.",
    suggested:
      "Built a React and TypeScript appointment portal backed by PostgreSQL, handling student queue booking and status updates for campus clinic visits.",
    rationale:
      "Surfaces TypeScript & PostgreSQL from your actual repo to match the JD—no invented metrics.",
  },
  {
    id: "org-bullet",
    section: "Student Organization · Web Committee",
    original: "Helped maintain the organization website and fixed layout bugs.",
    suggested:
      "Maintained the student organization website in Tailwind CSS, resolving mobile layout issues and keeping event pages accessible across devices.",
    rationale:
      "Clarifies the real tools you used (Tailwind CSS, mobile responsiveness) without overstating your role.",
  },
];

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "Saved",
  "Applied",
  "Interview",
  "Offer",
];

export const INITIAL_APPLICATIONS: TrackedApplicationItem[] = [
  {
    id: "app-1",
    role: "Frontend Engineering Intern (OJT)",
    company: "BGC Fintech Studio",
    location: "BGC, Taguig",
    status: "Interview",
    nextStep: "Technical chat · Thu 2:00 PM",
  },
  {
    id: "app-2",
    role: "Junior Full-Stack Developer",
    company: "Ayala Commerce Labs",
    location: "Makati City",
    status: "Applied",
    nextStep: "Follow up in 5 days",
  },
  {
    id: "app-3",
    role: "Product Engineering Intern",
    company: "Manila Cloud Collective",
    location: "Remote (PH)",
    status: "Saved",
    nextStep: "Tailor capstone bullets",
  },
];
