# workslop — Deployment Plan, Backup Plan, Troubleshooting & AI Demo Video Kit

> **Application:** `workslop` — AI-Powered Job Search, Resume Builder & Application Management Platform for Students & Fresh Graduates  
> **Frontend Hosting:** Vercel (Next.js 16 + React 19 + TypeScript + Tailwind CSS v4)  
> **Backend & Data:** Supabase (PostgreSQL with RLS, Auth, Storage)  
> **AI Engine:** Google Gemini API (Server-side only)

---

## 1. Deployment Plan (Vercel + Supabase)

### 1.1 Production Architecture

```mermaid
flowchart LR
    U["User Browser (Desktop / Mobile)"] -->|HTTPS| V["Vercel Edge Network (Next.js 16 App Router)"]
    V -->|Server Actions & Route Handlers| SB_AUTH["Supabase Auth (JWT / PKCE / Cookies)"]
    V -->|RLS-Enforced Queries| SB_DB["Supabase PostgreSQL (Profiles, Jobs, Resumes, Applications)"]
    V -->|Signed URLs| SB_ST["Supabase Storage (Avatars & Resume Assets)"]
    V -->|Server-Only API Key| AI["Google Gemini API (AI Resume Studio)"]
    GH["GitHub Repository (main branch)"] -->|Auto CI/CD Build & Deploy| V
```

### 1.2 Environment & Stack Summary

| Layer | Service | Purpose | Security Boundary |
| :--- | :--- | :--- | :--- |
| **Frontend / SSR** | Vercel | Hosts Next.js 16 (`next build` with Turbopack), SSR, Server Actions, Edge HTTPS | Public HTTPS; automatic SSL & DDoS protection |
| **Database** | Supabase PostgreSQL | Stores profiles, job listings, match scores, resumes, application tracker, feedback | Row Level Security (RLS) enforced on every user table |
| **Authentication** | Supabase Auth | Email/password & OAuth PKCE via `/auth/callback` | HTTP-only cookies managed by `@supabase/ssr` |
| **AI Processing** | Google Gemini API | Analyzes job descriptions & suggests truthful resume improvements | `GEMINI_API_KEY` stored server-side only (never `NEXT_PUBLIC_`) |
| **Source Control** | GitHub | `main` branch triggers Production deploys; PR branches create Preview deploys | Branch protection + CI checks (`vitest`, `tsc`, `eslint`) |

### 1.3 Step-by-Step Deployment Procedure

#### Phase A — Pre-Deployment Verification (Local / CI)
Run all quality gates before pushing to `main`:

```bash
npm test            # Vitest unit test suite (106+ tests)
npx tsc --noEmit    # Strict TypeScript type-checking
npm run lint        # ESLint verification
npm run build       # Verify Next.js 16 production build succeeds
```

#### Phase B — Production Database & Schema Setup (Supabase)
Apply all versioned SQL migrations from `supabase/migrations/` to the production Supabase project in order:
1. `0001_init_auth_profile.sql` — Auth hooks & user profiles + RLS
2. `0002_application_tracker.sql` — Application pipeline & activity logs + RLS
3. `0003_resumes.sql` — Resume builder documents & sections + RLS
4. `0004_jobs_matching.sql` — Job listings & skill matching schema
5. `0005_ai_studio.sql` — AI Resume Studio sessions & suggestions
6. `0006_profile_skill_levels.sql` — Skill proficiency levels
7. `20261203142600_feedback_submissions.sql` — In-app feedback submissions

Verify in Supabase Dashboard → **Database → Policies** that RLS is enabled on every user-owned table.

#### Phase C — Vercel Project Configuration
1. Import the GitHub repository into **Vercel** (`Add New → Project`).
2. Confirm build settings:
   - **Framework Preset:** Next.js
   - **Build Command:** `npm run build`
   - **Install Command:** `npm install`
   - **Node.js Version:** `20.x` or `22.x`
3. Configure **Environment Variables** in Vercel (`Project Settings → Environment Variables` for **Production** and **Preview**):

| Variable | Scope | Visibility | Description |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Prod + Preview | Public | Production Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Prod + Preview | Public | Supabase publishable/anon key (safe with RLS) |
| `GEMINI_API_KEY` | Prod + Preview | **Secret (Server-Only)** | Google Gemini API key for AI Resume Studio |

> **Security Rule:** Never expose `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY` with a `NEXT_PUBLIC_` prefix.

#### Phase D — Supabase Auth URL Whitelisting
In **Supabase Dashboard → Authentication → URL Configuration**:
- Set **Site URL** to `https://<your-vercel-domain>.vercel.app` (or custom domain).
- Add **Redirect URLs**:
  - `https://<your-vercel-domain>.vercel.app/auth/callback`
  - `https://*-<your-vercel-team>.vercel.app/auth/callback` (for Preview deploys)

#### Phase E — Post-Deployment Smoke Test Checklist
- [ ] Landing page (`/`) loads over HTTPS with zero console errors.
- [ ] Sign up / Sign in (`/login` → `/auth/callback` → `/app`) establishes a valid session.
- [ ] Dashboard (`/app`), Job Discovery (`/app/jobs`), Applications (`/app/applications`), Resume Builder (`/app/resumes`), AI Resume Studio (`/app/studio`), Profile (`/app/profile`), and Settings (`/app/settings`) all render with live Supabase data.
- [ ] AI Resume Studio returns a valid tailored suggestion from Gemini API.
- [ ] Unauthenticated requests to `/app/*` redirect cleanly to `/login`.

#### Phase F — Zero-Downtime Rollback Plan
- Every Vercel deployment is **immutable**. If a bad release reaches production, open **Vercel Dashboard → Deployments**, select the previous healthy deployment, and click **Instant Rollback** (restores traffic in < 10 seconds without rebuilding).
- Database migrations follow **expand-and-contract** discipline (additive changes first) so code rollbacks remain compatible with the live schema.

---

## 2. Backup & Disaster Recovery Plan

### 2.1 Backup Strategy Comparison: Full vs. Differential vs. Incremental vs. Hybrid

| Strategy | How It Works | Restore Speed | Storage Cost | Data Loss Window (RPO) | Fit for `workslop` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Full Backup** | Copies 100% of the database every cycle (e.g., daily) | **Fastest** (1 snapshot) | **Highest** | Up to 24 hours | Too coarse alone — students could lose a full day of resume edits |
| **Differential Backup** | Copies all changes since the **last Full** backup | **Medium** (Last Full + latest Differential) | **Medium** (grows each day until next Full) | Up to 24 hours | Better than Full-only, but still risks up to 24h of lost edits |
| **Incremental Backup** | Copies only changes since the **previous** backup (PostgreSQL WAL segments) | **Slower chain** (Full + all incrementals) | **Lowest** | **Minutes / Seconds** | Ideal for frequent small writes, but requires a Full anchor |
| **Hybrid (Full + Incremental PITR)** ✅ | **Daily Full snapshots** + continuous **Incremental WAL archiving (PITR)** | **Fast & Precise** (automated replay from latest Full + WAL) | **Balanced / Low** | **< 5 minutes (PITR)** | **Best fit** — native to Supabase PostgreSQL + protects frequent resume/application writes |

### 2.2 Why Hybrid (Daily Full + Incremental WAL/PITR) Is Best for `workslop`
1. **Matches real write patterns:** Students edit resumes (`resumes`), log job applications (`applications`), and update skills (`profiles`) in small, frequent bursts. Full hourly backups would waste storage; continuous incremental WAL segments are tiny and capture every committed transaction.
2. **Native to the stack:** Supabase PostgreSQL natively pairs **automated daily Full backups** with **Incremental Point-in-Time Recovery (PITR)**, allowing recovery to any specific minute before an accidental deletion or bad migration.
3. **Code is already immutable:** Application source code lives in **GitHub** and every production build is preserved as an immutable snapshot on **Vercel**, so backup effort focuses squarely on stateful data (PostgreSQL + Storage).

### 2.3 Backup Schedule, Retention & Recovery Targets

| Asset | Backup Method | Frequency | Retention | Target RPO | Target RTO |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **PostgreSQL Database** | Supabase Automated Daily Full + Incremental WAL (PITR) | Daily Full + Continuous WAL | 7–30 days (Supabase) + 4 weekly off-site encrypted `pg_dump` | **< 5 min** (PITR) / 24h (Free tier daily) | **< 30 min** |
| **Database Schema** | Versioned SQL files in `supabase/migrations/` | Every schema change | Permanent (Git history) | **0 (Git)** | **< 5 min** |
| **Supabase Storage** (avatars/files) | Scheduled sync to secondary encrypted bucket/archive | Weekly Full + Daily Incremental sync | 30 days | **24 hours** | **< 1 hour** |
| **Application Code & Builds** | GitHub repository + Vercel immutable deployments | Every commit / deploy | Permanent (Git) | **0** | **< 1 min** (Vercel Instant Rollback) |
| **Environment Secrets** | Encrypted password manager / vault (1Password / Bitwarden) | On every key rotation | Versioned history | **0** | **< 5 min** |

### 2.4 Backup Verification & Restore Drill
A backup is only reliable if tested:
1. **Monthly Restore Test:** Export the latest backup (or trigger a Supabase PITR restore) into a **staging/branch Supabase project** (never production).
2. **Integrity Check:** Verify row counts across `profiles`, `applications`, `resumes`, and `jobs`, and confirm RLS policies remain active.
3. **Manual Off-Site Snapshot Command (Weekly Admin Script):**
   ```bash
   # Logical full backup (compressed custom format) stored in encrypted off-site storage
   pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --file="workslop-backup-$(date +%Y%m%d).dump"
   ```

---

## 3. Troubleshooting Showcase

### Case 1 (Primary Deep-Dive): Login & Auth Callback Fails After Deploying to Vercel

- **Symptom:**  
  After deploying `workslop` to Vercel, signing in or confirming an email redirects the user either back to `http://localhost:3000` (connection refused) or to `/login?error=auth_callback_failed`.

- **Root Cause:**  
  In `app/auth/callback/route.ts`, `workslop` exchanges the Supabase PKCE `code` for a session via `supabase.auth.exchangeCodeForSession(code)` and redirects to `${origin}/login?error=auth_callback_failed` on failure. When deploying to Vercel, **Supabase Auth → URL Configuration** still has `Site URL` set to `http://localhost:3000` and does not whitelist `https://<your-app>.vercel.app/auth/callback`. Supabase rejects the production callback URL, causing the session exchange to fail.

- **Diagnostic Steps:**
  1. Open **Browser DevTools → Network** during login and inspect the `302` redirect URL coming from `*.supabase.co/auth/v1/*` — check whether `redirect_to` points to `localhost:3000` or returns an error.
  2. Check **Vercel Dashboard → Logs (Runtime Logs)** for `/auth/callback` requests returning `307`/`302` to `/login?error=auth_callback_failed`.
  3. Open **Supabase Dashboard → Authentication → URL Configuration** and verify `Site URL` and `Redirect URLs`.

- **Resolution:**
  1. In **Supabase Dashboard → Authentication → URL Configuration**:
     - Update **Site URL** to `https://<your-app>.vercel.app`.
     - Add `https://<your-app>.vercel.app/auth/callback` to **Redirect URLs**.
  2. In **Vercel → Project Settings → Environment Variables**, confirm `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` match the exact production Supabase project (not a local/staging instance).
  3. Trigger a fresh Vercel deployment if environment variables were updated.

- **Verification:**  
  Sign in via an Incognito browser window on the production Vercel URL. Confirm `/auth/callback` returns a clean redirect to `/app` with valid `sb-*-auth-token` cookies and dashboard data loads immediately.

---

### Case 2 (Secondary): AI Resume Studio Fails in Production (`GEMINI_API_KEY` / Timeout)

- **Symptom:**  
  Clicking **"Analyze & Tailor"** in `/app/studio` shows an error toast or returns HTTP `500` in Vercel production, even though it worked locally.

- **Root Cause:**  
  `GEMINI_API_KEY` existed in local `.env.local` (which is gitignored) but was not added to **Vercel Production Environment Variables**, or the Gemini API key hit a quota/region limit.

- **Diagnostic Steps:**
  1. Open **Vercel Dashboard → Logs** and filter by `/app/studio` Server Actions / API routes.
  2. Inspect the server error stack for missing `GEMINI_API_KEY` or `429 RESOURCE_EXHAUSTED` from `@google/genai`.

- **Resolution:**
  1. Add `GEMINI_API_KEY` in **Vercel → Project Settings → Environment Variables** (checked for **Production** and **Preview**).
  2. Redeploy the latest commit so serverless functions pick up the new secret.
  3. Verify `/app/studio` generates tailored resume suggestions and renders the review diff cleanly.

---

## 4. Fast-Paced AI Demo Video Kit (35-Second 16:9 Product Trailer)

### 4.1 Screenshot Asset Sequence (`docs/demo-screenshots/`)

All 8 screenshots are captured at **16:9 Retina resolution (2880×1620)** in consistent light editorial theme:

| Order | File | Screen / Feature | Duration |
| :---: | :--- | :--- | :---: |
| **01** | `docs/demo-screenshots/01-landing.png` | Landing Page Hero & Value Prop | `0:00 – 0:04` (4s) |
| **02** | `docs/demo-screenshots/02-home.png` | Home Dashboard (Readiness, Stats & Heatmap) | `0:04 – 0:09` (5s) |
| **03** | `docs/demo-screenshots/03-jobs.png` | Smart Job Discovery & Skill Match Scores | `0:09 – 0:14` (5s) |
| **04** | `docs/demo-screenshots/04-applications.png` | Application Tracker & Pipeline Statuses | `0:14 – 0:19` (5s) |
| **05** | `docs/demo-screenshots/05-resumes.png` | Visual Resume Builder & ATS PDF Export | `0:19 – 0:23` (4s) |
| **06** | `docs/demo-screenshots/06-studio.png` | AI Resume Studio (Gemini Tailoring) | `0:23 – 0:28` (5s) |
| **07** | `docs/demo-screenshots/07-profile.png` | Student Profile, Skills & 3D Interactive Badge | `0:28 – 0:32` (4s) |
| **08** | `docs/demo-screenshots/08-settings.png` | Workspace Settings & Clean Closing CTA | `0:32 – 0:35` (3s) |

---

### 4.2 Copy-Paste Master Prompt (For CapCut AI / Runway / Kling / Veo / Luma / Sora)

```text
Create a crisp, fast-paced 35-second 16:9 widescreen SaaS product demo video for "workslop" — an AI-powered job search, resume builder, and application tracker for students and fresh graduates.

VISUAL STYLE & MOOD:
- Apple-style clean editorial SaaS launch trailer (minimal, sharp, confident, modern).
- Preserve the uploaded UI screenshots with 100% crisp readability — NO warping, NO distorted text, NO hallucinated UI elements.
- Use smooth, energetic camera motion: subtle 3D perspective tilt, punchy zoom-ins toward key cards/buttons, and fast whip-pan / match-cut transitions timed to the beat.
- Clean typography overlay: bold Inter sans-serif, high-contrast black (#0b0c0b) or white pill captions in the lower-third or top corner, 3–5 words max per scene.
- Audio: upbeat, modern minimal electronic/lo-fi tech beat with crisp subtle UI whoosh & click sound effects on transitions.

EXACT SCENE TIMELINE (35 SECONDS TOTAL):
- 0:00–0:04 [Image 01-landing.png]: Fast punch-in on the hero headline. Caption: "Meet workslop." / "Job hunting, simplified."
- 0:04–0:09 [Image 02-home.png]: Smooth glide across the dashboard cards, readiness score, and amber activity heatmap. Caption: "Your entire job search. One calm workspace."
- 0:09–0:14 [Image 03-jobs.png]: Quick zoom onto job cards and green skill-match percentages. Caption: "Discover matched internships & roles."
- 0:14–0:19 [Image 04-applications.png]: Crisp horizontal pan across the application pipeline and status badges. Caption: "Track every application effortlessly."
- 0:19–0:23 [Image 05-resumes.png]: Smooth zoom into the resume builder workspace. Caption: "Build clean, ATS-ready resumes."
- 0:23–0:28 [Image 06-studio.png]: Energetic focus on the AI Resume Studio tailoring panel. Caption: "Tailor truthfully with Gemini AI."
- 0:28–0:32 [Image 07-profile.png]: Dynamic slow-zoom on the student profile, skill tags, and 3D ID badge. Caption: "Showcase your real skills."
- 0:32–0:35 [Image 08-settings.png → Clean End Card]: Quick glimpse of theme/settings, cutting to a crisp white end card with bold black text: "workslop — Land your first role faster."

PACING RULE: Keep every cut tight (3–5 seconds), energetic, and easy to follow at a glance. End cleanly at 0:35 on the final beat.
```

### 4.3 Optional Fast Voiceover Script (35 Seconds, ~80 Words)

> *"Job hunting as a student shouldn't feel chaotic. Meet **workslop** — one calm workspace for your entire career launch. See your readiness and daily streak at a glance. Discover internships matched to your real skills. Track every application from saved to offer without messy spreadsheets. Build crisp, ATS-ready resumes in minutes — and tailor them truthfully to any job description with Gemini AI. Showcase your verified skills on a clean profile, customized your way. **workslop** — land your first role faster."*

### 4.4 Quick Workflow Tips for Generating the Video
- **If using CapCut / Canva / Premiere:** Import `01-landing.png` through `08-settings.png` in numbered order, set clip lengths to `4s, 5s, 5s, 5s, 4s, 5s, 4s, 3s`, apply subtle `100% → 108%` ease-out scale keyframes, add `0.2s` whip-slide transitions, and paste the short captions from Section 4.2.
- **If using Image-to-Video AI (Runway Gen-4 / Kling / Veo / Luma):** Generate each 4–5s clip individually using its matching screenshot as the **start frame** with the exact per-scene motion line above (so UI text stays razor sharp), then stitch the 8 clips together with an upbeat tech beat.
