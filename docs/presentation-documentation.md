# workslop — System Documentation, Deployment, Maintenance & User Manual

---

## 1. Project Overview and Purpose

### Overview
workslop is an AI-powered job discovery, resume tailoring, and application management web platform built specifically for students, on-the-job trainees (OJT), and fresh graduates in the Philippines, with an architecture designed to scale globally.

The platform brings the entire early-career job search workflow into one focused workspace:
- **Job Discovery & Transparent Matching:** Curates daily early-career Philippine job listings (internships, OJTs, and entry-level roles) and computes transparent, skill-by-skill match scores against each student's real profile.
- **Resume Builder & PDF Import:** Lets students build clean, ATS-friendly resumes or import an existing PDF CV using AI extraction, with full manual review and editing before saving.
- **AI Resume Studio:** Analyzes a target job description against the student's verified resume and suggests strictly truthful, grounded improvements for their summary and experience bullets, while honestly flagging missing skills rather than fabricating qualifications.
- **Application Tracker & Dashboard:** Provides a Kanban and table tracker for job applications (Saved, Applied, Interview, Offer, Rejected), follow-up reminders, a 4-week activity heatmap, dynamic daily job-search goals, and an interactive 3D Career Pass on the student's profile.

### Purpose
Students and fresh graduates often juggle scattered job boards, generic resumes, and unorganized spreadsheets, which leads to missed deadlines and low interview rates. workslop solves this by unifying job discovery, truthful AI-assisted resume tailoring, and application tracking into a single, mobile-responsive platform that protects user privacy and prevents AI fabrication.

*(Visual Reference: Insert `docs/system-architecture.png` here to illustrate the end-to-end flow from User to Vercel Web App, Upstash Redis, Supabase, and Google Gemini API.)*

---

## 2. Deployment Plan, Chosen Method, and Rationale

### Chosen Deployment Method
workslop uses a **Serverless Jamstack & Managed Cloud Architecture** deployed on **Vercel** with continuous deployment from **GitHub (`main` branch)**, paired with **Supabase Cloud** (PostgreSQL, Authentication, and Object Storage), **Upstash Redis** (serverless HTTP cache), and **Google Cloud APIs** (Gemini 3.5 Flash Lite and Google OAuth 2.0).

*(Visual Reference: Insert `docs/deployment-architecture.png` here to illustrate the Vercel Edge, Serverless Functions, Vercel Cron Jobs, and Managed Cloud Data Plane.)*

### Why This Method Was Chosen
1. **Zero-Server Overhead & Automatic Scaling (Vercel):** Next.js 16 runs natively on Vercel's Global Edge Network (static assets and `proxy.ts` authentication/role gate) and auto-scaling Node.js 22 Serverless Functions. There are no virtual machines or local Docker containers to patch or maintain.
2. **Elimination of Separate Worker Hosting:** Earlier prototypes used a separate local Docker n8n instance for job ingestion, which required managing an extra server and created over 180 internal tables in the database. Replacing n8n with native **Vercel Cron Jobs** (`vercel.json`) running directly against secured Next.js API routes (`/api/cron/jobs-sync` and `/api/cron/db-backup`) consolidated the entire backend into one deployable repository.
3. **Serverless-Safe Performance Caching (Upstash Redis):** Traditional TCP Redis fails or exhausts connections in serverless environments. Upstash Redis operates over HTTPS REST, caching the daily active job pool, dashboard category metrics, and sync locks with a 26-hour TTL so paginated `/api/jobs` reads stay fast all day without hitting PostgreSQL on every page turn.
4. **Unified Managed Data & Security Plane (Supabase):** Supabase provides managed PostgreSQL with strict Row-Level Security (RLS) across all application tables, built-in Email + Google OAuth 2.0 authentication, and S3-backed Object Storage (`avatars`, `resumes`, and private `db-backups`).
5. **Automated CI/CD Delivery:** Every commit pushed to `main` on GitHub triggers an automated Vercel production build, running TypeScript typechecking and Next.js bundling before promoting zero-downtime traffic.

### Production Deployment Checklist
1. Connect the GitHub repository (`main` branch) to Vercel.
2. Configure encrypted Production Environment Variables in Vercel Project Settings: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `CRON_SECRET`.
3. Update Supabase Authentication URL Configuration with the production Vercel Site URL and `/auth/callback` redirect URL, and enable Google OAuth credentials.
4. Verify both Vercel Cron Jobs are registered under Vercel Project Settings → Cron Jobs:
   - Daily PH Jobs Sync: `/api/cron/jobs-sync` at `0 0 * * *` UTC (8:00 AM PHT)
   - Daily Database Backup: `/api/cron/db-backup` at `0 18 * * *` UTC (2:00 AM PHT)
5. Confirm HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) and SSL/TLS 1.3 are active on the production domain.

---

## 3. Maintenance and Backup Plan

### Database Backup Strategy (Monthly Full + Daily Differential)
To protect user profiles, resumes, applications, and platform data against accidental loss or corruption while remaining 100% compatible with serverless deployment, workslop implements an automated **Monthly Full + Daily Differential** backup plan executed daily at **2:00 AM PHT (`0 18 * * *` UTC)** via Vercel Cron:

- **Monthly Full Backup (Day 1 of Every Month):** Exports every row across all 11 core workslop tables (`early_access_signups`, `profiles`, `profile_experiences`, `applications`, `application_activities`, `resumes`, `job_sources`, `job_listings`, `saved_jobs`, `ai_tailoring_sessions`, and `feedback_submissions`) into a structured JSON archive compressed with gzip (`.json.gz`) and stamped with a SHA-256 integrity checksum.
- **Daily Differential Backup (Days 2 through End of Month):** Exports all rows created or updated since that month's Day-1 Full Backup baseline and links each differential archive to its `base_backup_id`. If a differential runs in a month where no Full baseline exists yet, the system automatically promotes it to a Full backup so recovery is always complete.
- **Private Storage & Metadata Ledger:** Every archive is stored in a **private** `db-backups` Supabase Storage bucket (no public or authenticated direct access) and indexed in `public.db_backups` (RLS enabled with zero client policies — strictly `service_role` access only).
- **Step-Up Re-Authentication on Download:** Before any administrator can download a backup archive from the Admin Console (`/admin/backups`), the system requires re-entering the admin password, verifies it server-side against Supabase Auth, streams the `.json.gz` file with `Cache-Control: no-store`, and records the download count and timestamp in an audit log.
- **Recovery Procedure:** To restore to any point in a month, the administrator downloads the Day-1 Full Backup for that month plus the latest Daily Differential Backup, verifies their SHA-256 checksums, and replays the Full baseline followed by the Differential changes.

### Ongoing System Maintenance Schedule
- **Daily (Automated):** Vercel Cron refreshes daily PH early-career job listings into Supabase and Upstash Redis (with a safety guard that preserves previous active listings if an AI call fails), and executes the scheduled Full or Differential database backup.
- **Weekly:** Review Vercel function logs, Upstash Redis cache hit rates, and Gemini API quota/usage dashboards; verify that recent daily backups show `completed` status in `/admin/backups`.
- **Monthly:** Run `npm test` (144 automated unit & security tests), `npm run lint`, and `npx tsc --noEmit` on dependency updates; verify the Day-1 Full Backup archive by performing a test download and checksum check; run Supabase Security Advisors to confirm zero new RLS or privilege warnings.
- **Quarterly:** Rotate `CRON_SECRET` and review Supabase Auth password/leaked-password policies, third-party package advisories, and storage usage.

---

## 4. Troubleshooting Example Handled

### Incident: Pre-Deployment Security & Routing Hardening (Next.js 16 Build Failure, OAuth Callback 404, and Supabase `SECURITY DEFINER` Exposure)

**Symptom:**
During pre-deployment verification, three blocking issues surfaced back-to-back:
1. Running `npm run build` failed in Turbopack with: `Route segment config "dynamic" is not compatible with nextConfig.cacheComponents` on the new `/api/cron/jobs-sync` and `/api/jobs` route handlers.
2. Testing "Continue with Google" redirected back to `http://localhost:3000/auth/callback?code=...` and returned HTTP `404 Not Found`.
3. Running Supabase Security Advisors flagged two warnings (`0028` and `0029`): the `SECURITY DEFINER` trigger function `public.handle_new_user()` was executable by `anon` and `authenticated` roles through `/rest/v1/rpc/handle_new_user`.

**Root Cause Analysis:**
1. Next.js 16 with `cacheComponents: true` deprecates legacy `export const dynamic = "force-dynamic"` segment flags because Route Handlers reading request headers, cookies, or query parameters are automatically dynamic.
2. The session middleware (`proxy.ts`) matcher still referenced the retired `/api/jobs/ingest` path rather than excluding `/auth/callback` and cron routes, and running `next build` while `next dev` was active overwrote the `.next` dev route manifest.
3. PostgreSQL grants `EXECUTE` permission to `PUBLIC` by default on newly created functions in the `public` schema, exposing `SECURITY DEFINER` trigger functions to the Supabase Data API unless explicitly revoked.

**Resolution Applied:**
1. Removed `export const dynamic = "force-dynamic"` from `app/api/cron/jobs-sync/route.ts` and `app/api/jobs/route.ts`.
2. Updated `proxy.ts` to cleanly exclude `auth/callback`, `api/cron/jobs-sync`, and `api/cron/db-backup` from session interception, and restarted `next dev` to regenerate a clean `.next` manifest.
3. Applied an idempotent SQL security migration (`20261207133800_harden_security_definer_functions.sql`) executing `REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated` and pinning `search_path = ''` on `public.set_updated_at()`.
4. Added HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) in `next.config.ts` and automated security regression tests in `lib/__tests__/security.test.ts`.

**Verification & Outcome:**
- `npm run build` compiled all 22 routes cleanly with zero TypeScript or Turbopack errors.
- Google OAuth sign-in completed the `/auth/callback` session exchange cleanly and routed new users to the dashboard walkthrough and onboarding modal (`/app?tour=1`).
- Supabase Security Advisors cleared the `handle_new_user()` exposure warnings, and all 144 automated unit and security tests passed.

---

## 5. Short User Manual & Training Material (Students & Fresh Graduates)

### Getting Started: Creating Your Account
1. Open the workslop homepage and click **Get Started** (or go to `/signup`).
2. Choose either:
   - **Continue with Google** for one-click sign-up (automatically imports your name and profile photo), or
   - **Email & Password:** Enter your full name, email address, and a strong password meeting all 5 live checklist rules (at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character).
3. After signing in for the first time, follow the quick **Guided Workspace Walkthrough**, then complete the **3-step Onboarding Modal** (Basics, Education, and Skills) right on your dashboard so job match scores are accurate from day one.

### Navigating Your Home Dashboard (`/app`)
- **AI Match Spotlight & Job Categories:** See how many active Philippine early-career roles match your profile and jump straight into categories like Technology, Design, Data, Marketing, Business, Support, or Remote.
- **Today's Goals:** Each day at midnight (PHT), workslop refreshes 3 personalized daily goals tailored to your profile gaps and job-search momentum. Click a checkbox to mark a goal done, or click the arrow icon to jump directly to that task.
- **Application Journey:** Track your weekly progress across Saved, Applied, Interview, and Offer stages at a glance.

### Finding & Saving Jobs (`/app/jobs`)
1. Open **Find jobs** from the left sidebar.
2. Search by role, company, or skill (for example, `React`, `UI/UX`, or `BGC`), and filter by **Work Mode** (Remote, Hybrid, On-site), **Job Type** (Internship/OJT, Fresh Grad), or **Saved** roles.
3. Click any role to view its transparent **Match Score breakdown** (showing your matched skills and missing skills).
4. Click **Bookmark** to save a role for later, **Track Application** to add it directly to your Applications board, or **Apply** to open the employer's listing.
5. Use the numbered **Prev / 1 2 3 / Next** pagination controls at the bottom to browse the day's full catalog.

### Building & Tailoring Your Resume (`/app/resumes` & `/app/studio`)
1. Go to **AI resume** (or open **Resume builder** from the top-right Account menu).
2. Click **New Resume** to start from scratch, or **Upload PDF CV** to automatically extract your education, skills, and experience into an editable draft.
3. Open **AI Resume Studio** (`/app/studio`), select your resume, and paste a target job description.
4. Click **Analyze**. Review each AI-suggested edit side-by-side—every suggestion is grounded strictly in your real background and highlights honest skill gaps without fabricating experience.
5. Approve only the edits you want, then save or export your resume as a clean PDF.

### Tracking Applications (`/app/applications`)
1. Open **Applications** from the left sidebar (or click **Quick log app** at any time).
2. Switch between **Board (Kanban)** and **Table** views to manage every opportunity across Saved, Applied, Interview, Offer, and Rejected.
3. Click any application card to add notes, update status, or schedule a follow-up reminder so you never miss an interview.

### Managing Your Profile, Photo & Preferences (`/app/profile` & `/app/settings`)
1. Visit **My profile** (`/app/profile`) to view your interactive **3D Career Pass**, 4-week application activity heatmap, and interactive skill proficiency bars.
2. Visit **Settings** (`/app/settings`) to:
   - Upload or remove your **Profile Picture** (JPG, PNG, or WebP up to 2 MB — automatically updates your Account bar, profile page, and 3D Career Pass).
   - Update your education, target roles, skills, and experiences.
   - Switch between **Light and Dark Mode** and adjust **Interaction Sound Volume** using the volume slider (also accessible anytime from the top-right Account menu).
