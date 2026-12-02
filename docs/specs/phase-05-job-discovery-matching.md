# Phase 5 Spec — Job Discovery & Profile Matching

## Goal

Ship an extensible Job Discovery feed (`/app/jobs`) and transparent Job Matching engine tailored initially for Philippine internships, OJT openings, and fresh-grad roles, while keeping the ingestion layer cleanly abstracted for global sources and future Redis + BullMQ workers.

## Prerequisites

- Phase 1, Phase 2, and Phase 3 complete and QA-passed.

## Scope & Deliverables

### 1. Database Schema & RLS (`supabase/migrations/0004_jobs_matching.sql`)
- `job_sources` (`id`, `slug` unique, `name`, `region`, `enabled`, `last_synced_at`)
- `job_listings` (`id`, `source_id`, `external_id`, `title`, `company`, `location`, `country_code` default `'PH'`, `work_mode` in `('onsite','hybrid','remote')`, `employment_type` in `('internship','ojt','full_time','part_time','contract')`, `salary_min`, `salary_max`, `currency` default `'PHP'`, `required_skills` text[], `nice_to_have_skills` text[], `description`, `apply_url`, `posted_at`, `is_active`, `created_at`) — unique `(source_id, external_id)`. RLS: authenticated `SELECT` on active listings; writes restricted to server/service role.
- `saved_jobs` (`user_id`, `job_id`, `created_at`, primary key `(user_id, job_id)`) — RLS: `auth.uid() = user_id`.

### 2. Extensible Source Adapter & Worker-Ready Interface (`lib/jobs/`)
- Define a clean `JobSourceAdapter` interface (`fetchListings()`, `normalize()`) + `JobSyncQueue` interface so Phase 5 runs via Next.js server-side sync/seed adapters today and can plug into **Redis + BullMQ** workers later with zero UI/domain changes.
- Respect third-party platform terms and API policies — no unauthorized scraping; include curated/seed PH internship & fresh-grad listings for immediate end-to-end usability plus adapter structure for sanctioned public APIs.

### 3. Transparent Job Matching Engine (`lib/jobs/matcher.ts`)
- Pure, deterministic, well-tested scoring module comparing `job_listings` against the user's real `profiles` + `profile_experiences`:
  - Skill overlap (required vs. nice-to-have)
  - Role/track alignment (internship / fresh grad / target roles)
  - Location / remote preference
- Returns `{ score: 0..100, matchedSkills, missingSkills, reasons[] }` — always explainable, never a black box.

### 4. Job Discovery UI (`/app/jobs`)
- Filter bar: search query, work mode (`Remote`, `Hybrid`, `Onsite`), type (`Internship / OJT`, `Fresh Grad`), and sort (`Best Match`, `Newest`).
- Clean job list + detail panel showing transparent match breakdown, matched/missing skills, **"Save to Tracker"** (creates a `saved` record in `applications`), **"Tailor in AI Studio"** link (Phase 6), and external **"Apply directly"** link (no auto-apply!).
- Wire Dashboard (`/app`) top job recommendations to the real matcher.

## Acceptance Criteria

- [ ] Job listings load with search, filter, and deterministic match scores grounded in user profile.
- [ ] "Save to Tracker" creates a real tracked application without duplicating.
- [ ] External apply opens the employer's URL directly (strictly no automatic job applications).
- [ ] `JobSourceAdapter` and `JobSyncQueue` abstractions are clean and unit-tested.
- [ ] Vitest thoroughly tests `matcher.ts` edge cases (empty profile, partial skills, remote match, case-insensitive skill normalization).
- [ ] All 5 QA gates pass.
