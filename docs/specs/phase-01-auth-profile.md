# Phase 1 Spec — Foundation, Auth, Supabase & Student Profile

## Goal

Establish the secure Supabase backend foundation, authentication flow, student/fresh-grad profile (the single source of truth for all downstream features), Vitest test harness, and real Early Access persistence.

## Prerequisites

- `.env.local` populated with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- SQL migration script ready to apply in Supabase SQL Editor (saved in `supabase/migrations/0001_init_auth_profile.sql`).

## Scope & Deliverables

### 1. Test Harness (Vitest)
- Install `vitest` (and `@vitejs/plugin-react` / `jsdom` if needed for pure/component tests).
- Add `"test": "vitest run"` and `"test:watch": "vitest"` to `package.json`.
- Add unit tests for `lib/early-access.ts` and profile Zod schemas.

### 2. Supabase SSR Integration
- Install `@supabase/supabase-js` and `@supabase/ssr`.
- Create:
  - `lib/supabase/client.ts` (browser client)
  - `lib/supabase/server.ts` (Next.js 16 async `cookies()` server client)
  - `lib/supabase/proxy.ts` + Next.js 16 session refresh proxy/middleware (read `node_modules/next/dist/docs/` for Next.js 16 `proxy.ts` vs `middleware.ts` convention before writing!).
- Never expose `service_role` keys to the client.

### 3. Database Schema & Row Level Security (`supabase/migrations/0001_init_auth_profile.sql`)
- `early_access_signups` (`id`, `email` unique, `stage`, `created_at`) — RLS allows anonymous `INSERT`, restricts `SELECT`/`UPDATE`/`DELETE` to service role.
- `profiles` (`id` references `auth.users(id)` on delete cascade, `full_name`, `career_stage`, `university`, `degree`, `graduation_year`, `location`, `target_roles` text[], `skills` text[], `bio`, `onboarding_completed` boolean, `created_at`, `updated_at`) — RLS: `auth.uid() = id` for all operations.
- `profile_experiences` (`id`, `user_id`, `type` in `('project','internship','work','org')`, `title`, `organization`, `start_date`, `end_date`, `bullets` text[], `skills_used` text[], `created_at`) — RLS: `auth.uid() = user_id`.
- Auto-create `profiles` row via Postgres trigger on `auth.users` insert (or upsert on first authenticated load).

### 4. Auth Routes & Flows
- `/login` and `/signup` pages styled in the `workslop` light/dark-ready palette (`#f2f1ee` muted canvas, crisp `#ffffff` card, Cobalt `#2563eb` focus/accent, `iconoir-react` icons).
- Email + password sign-up, sign-in, and sign-out via Server Actions validated with Zod.
- `/auth/callback` route handler for email confirmation links.
- Protect `/app/*` routes: unauthenticated users redirect to `/login`; authenticated users visiting `/login` or `/signup` redirect to `/app`.

### 5. Student Profile & Onboarding (`/app/onboarding` & `/app/profile`)
- Clean, calm multi-step or sectioned profile editor capturing the user's **real** background:
  - Basics (name, career stage, location, target roles)
  - Education (university, degree, graduation year)
  - Skills (tag input)
  - Projects / Internships / Org Experience (title, org, dates, bullet points)
- Zod validation on all inputs; loading, error, empty, and saved toast states.

### 6. Wire Landing Page Early Access to Supabase
- Update `lib/early-access.ts` (or a Server Action) to insert into `early_access_signups` in Supabase with graceful duplicate-email handling and local fallback feedback.

## Acceptance Criteria

- [ ] `supabase/migrations/0001_init_auth_profile.sql` defines all tables and strict RLS policies.
- [ ] Unauthenticated requests to `/app` redirect to `/login`.
- [ ] Sign-up, sign-in, and sign-out work end-to-end with Zod validation and clear error states.
- [ ] Profile + experiences CRUD persists to Supabase under the signed-in user's RLS scope.
- [ ] Early Access modal writes to `early_access_signups` via server-side action.
- [ ] Vitest runs cleanly (`npm run test`) covering Zod schemas and validation logic.
- [ ] All 5 QA gates pass (`tsc`, `lint`, `test`, `build`, `review`).
