<div align="center">
  <img src="public/logo.png" alt="workslop logo" width="56" height="56" />
  <h1>workslop</h1>
  <p><strong>AI-powered job search, truthful resume studio, and application workspace for students, interns, and fresh graduates.</strong></p>
  <p>Built first for the Philippines, designed to scale globally.</p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16-0b0c0b?style=flat-square&logo=next.js" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-0b0c0b?style=flat-square&logo=react" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-0b0c0b?style=flat-square&logo=typescript" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-34a45d?style=flat-square&logo=supabase" alt="Supabase" />
    <img src="https://img.shields.io/badge/Gemini-AI%20Studio-3b34a4?style=flat-square" alt="Gemini AI" />
  </p>
</div>

---

## Overview

**workslop** replaces scattered spreadsheets, blind applying, and fabricated AI resumes with one calm workspace. Students and early-career job seekers set up their real skills, projects, and education once—then use that verified profile across transparent job matching, a live ATS resume builder, an approval-first AI Resume Studio, and a Kanban application tracker.

![workslop Landing Page](docs/screenshots/landing-hero.png)

---

## Product Tour & Screenshots

### Landing & Authentication (Light & Dark Mode)

| Dark Mode Hero | Sign In | Create Account |
| :---: | :---: | :---: |
| ![Landing Dark Mode](docs/screenshots/landing-dark.png) | ![Sign In](docs/screenshots/auth-login.png) | ![Create Account](docs/screenshots/auth-signup.png) |

### Home Dashboard
View profile readiness, activity heatmaps, top matched roles, and upcoming interview reminders in one place.

![Home Dashboard](public/screenshots/home.png)

### Job Discovery & Transparent Matching
Discover internships and entry-level roles with explainable match scores grounded strictly in your real skills, projects, and target roles—plus one-click **Save to Tracker** and **Tailor in AI Studio**.

![Job Discovery](public/screenshots/jobs.png)

### Application Tracker (Kanban & Timeline)
Track applications across pipeline stages (`Saved` → `Applied` → `Interview` → `Offer` → `Rejected`), log recruiter notes and follow-ups, and set interview reminders.

![Application Tracker](public/screenshots/applications.png)

### Truthful AI Resume Studio & ATS Resume Builder
Analyze any job description against your resume using the server-side Gemini API. Every suggestion cites the exact grounded fact from your profile, never fabricates skills or experience, and requires explicit user approval before applying changes or exporting an ATS-ready PDF.

![AI Resume Studio](public/screenshots/studio.png)

### Student Profile & Career Pass
Maintain your verified education, real projects, internships, and skill proficiency levels—synced live across matching, resumes, and AI tailoring.

![Student Profile](public/screenshots/profile.png)

---

## Core Features

- **Job Discovery & Transparent Matching:** Filter internships and entry-level opportunities by work mode, employment type, and saved status, with explainable skill match breakdowns.
- **Resume Builder & PDF Export:** Visual live-preview resume editor (`Clean ATS` and `Modern Minimal` templates), `Ctrl/Cmd+S` save shortcut, PDF CV import via Gemini, and crisp selectable PDF export.
- **Truthful AI Resume Studio:** Server-side Gemini analysis that treats job descriptions and uploaded PDFs as untrusted input, validates outputs with Zod, and requires side-by-side diff approval before writing changes.
- **Application Tracker:** Drag-and-drop Kanban board, quick-log modal from anywhere in the shell, per-application activity timelines, and interview reminders.
- **Tactile UI & Interaction Audio:** Apple-inspired critically damped spring transitions (`motion`), `ActionButton` loading/success/error morphing states, and live-synthesized Web Audio interaction cues (`cuelume`) with instant mute controls in Settings and the Account bar.
- **Privacy & Security by Default:** Supabase Auth + PostgreSQL Row Level Security (RLS) on every user table, strict Zod input/output validation, and server-only AI API keys.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 |
| **Styling & Motion** | Tailwind CSS v4, `motion` (`motion/react`), `iconoir-react` |
| **Interaction Audio** | `cuelume` (Web Audio API live synthesis) |
| **Backend & Auth** | Supabase (`@supabase/ssr`, `@supabase/supabase-js`), PostgreSQL + RLS |
| **AI Integration** | Google Gemini API (`@google/genai`, server-side only) |
| **Validation & Testing** | Zod v4, Vitest, Playwright |

---

## Project Structure

```text
workslop/
├── app/
│   ├── page.tsx                  # Public landing page
│   ├── login/ & signup/          # Auth routes + /auth/callback
│   └── app/                      # Authenticated workspace routes
│       ├── page.tsx              # Home dashboard
│       ├── jobs/                 # Job discovery & matching
│       ├── applications/         # Kanban application tracker
│       ├── resumes/              # Resume library & [id] live editor
│       ├── studio/               # AI Resume Studio
│       ├── profile/              # Career Pass & skill levels
│       ├── settings/             # Profile editor, theme & sound preferences
│       ├── roadmap/ & feedback/  # Product roadmap & feedback submissions
├── components/                   # Modular UI, shell, sound, theme, and domain workspaces
├── lib/                          # Server actions, Supabase queries, Zod schemas, AI & sound utils
├── supabase/migrations/          # Ordered SQL schema & RLS migrations
├── docs/
│   ├── screenshots/              # Playwright MCP screenshots for README
│   └── specs/                    # Phase specifications (Phases 1–6)
└── public/screenshots/           # Authenticated workspace previews
```

---

## Getting Started

### 1. Prerequisites

- **Node.js** 20+ and **npm**
- A **Supabase** project (for Auth, Postgres, and Storage)
- A **Google Gemini API key** (for AI Resume Studio & PDF CV import)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
GEMINI_API_KEY=your-gemini-api-key
```

> **Note:** `GEMINI_API_KEY` is strictly server-side and is never exposed to the browser.

### 4. Apply Database Migrations

Run the SQL migrations in `supabase/migrations/` in order via the Supabase CLI (`supabase db push`) or the Supabase SQL Editor:

1. `0001_init_auth_profile.sql`
2. `0002_application_tracker.sql`
3. `0003_resumes.sql`
4. `0004_jobs_matching.sql`
5. `0005_ai_studio.sql`
6. `0006_profile_skill_levels.sql`
7. `20261203142600_feedback_submissions.sql`

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the optimized production bundle |
| `npm run start` | Serve the production build locally |
| `npm run lint` | Run ESLint across the codebase |
| `npm test` | Run the Vitest unit test suite |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run capture:screenshots` | Re-capture workspace screenshots via Playwright |

---

## License

Private / All rights reserved.
