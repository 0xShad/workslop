# workslop — Master Orchestrator & Phase Specs

This directory is the single source of truth for completing **workslop** from the completed landing page (Phase 0) through full MVP launch (Phase 6).

---

## Agent Architecture (Continuous Autonomous Supervision)

The **Orchestrator** (primary agent) supervises three specialized subagents per phase continuously from Phase 1 through Phase 6:

```text
Orchestrator
  ├── 0. Create branch `feat/phase-0N-<slug>` off `main`
  ├── 1. Builder Agent (`builder`)
  │      Reads phase spec + AGENTS.md + apple-design + Next.js 16 docs.
  │      Implements schema/SQL, server logic, Zod schemas, motion-polished UI, and Vitest tests.
  ├── 2. QA Agent (`qa-verifier`)
  │      Runs all 5 QA gates independently. Reports PASS or actionable FAIL list.
  │      If FAIL → Orchestrator routes fixes back to Builder until PASS.
  └── 3. Commit & Merge Agent (`git-committer`)
         Runs ONLY after QA returns PASS.
         Creates grouped, atomic Conventional Commits on the phase branch,
         merges into `main` (`--no-ff`), and deletes the merged branch.
```

### Strict 5-Gate QA Protocol (Required before every commit)

Every phase MUST pass all 5 gates with zero errors:

1. **Type Safety:** `npx tsc --noEmit` — 0 errors.
2. **Linting:** `npm run lint` — 0 errors.
3. **Automated Tests:** `npm run test` (Vitest) — all unit & integration tests pass (Zod validation, business logic, match scoring, AI output guards).
4. **Production Build:** `npm run build` — clean Next.js 16 production build.
5. **Spec, Security & Design Review:**
   - Every acceptance criterion in the phase `spec.md` is met.
   - Auth & Supabase RLS enforced on every user-owned table (no service-role or secret keys leaked to client).
   - Untrusted inputs validated with Zod; AI outputs validated and never fabricated.
   - Mobile-responsive (`360px+`), `apple-design` craft, and proper loading / error / empty / success states.

---

## Phase Roadmap

| Phase | Spec | Status | Depends On | Key Deliverables |
| :--- | :--- | :--- | :--- | :--- |
| **0** | Landing Page (`/`) | **Done** | — | Hero, 3-Tab Preview, ReviewArc, FeatureSection, How It Works, Early Access modal |
| **1** | [phase-01-auth-profile.md](./phase-01-auth-profile.md) | **Done** | `.env.local` (Supabase) | Supabase SSR client, Auth (email/password + OAuth-ready), SQL schema + RLS, Student Profile onboarding, Vitest setup, wire Early Access |
| **2** | [phase-02-app-shell-dashboard.md](./phase-02-app-shell-dashboard.md) | **Done** | Phase 1 | Protected `/app` shell, responsive sidebar/mobile nav, Dashboard stats & reminders, light/dark mode toggle |
| **3** | [phase-03-application-tracker.md](./phase-03-application-tracker.md) | **Done** | Phase 2 | Applications CRUD, status pipeline, interview dates, notes, activity log, search & filter |
| **4** | [phase-04-resume-builder-pdf.md](./phase-04-resume-builder-pdf.md) | **Done** | Phase 1, 2 | Structured Resume Builder bound to real profile, live preview, crisp PDF export, Supabase Storage snapshots |
| **5** | [phase-05-job-discovery-matching.md](./phase-05-job-discovery-matching.md) | **Done** | Phase 1, 2 | Extensible PH/global job source adapter interface (worker-ready for Redis/BullMQ), job feed, transparent profile match scoring, save-to-tracker |
| **6** | [phase-06-ai-resume-studio.md](./phase-06-ai-resume-studio.md) | **Done** | Phase 4, 5 + `GEMINI_API_KEY` | Gemini API server-side JD analysis, untrusted input sanitization, Zod-validated truthful suggestions, side-by-side human-in-the-loop approval before applying |

---

## Environment Variables

See `.env.example` at the repository root. Never commit `.env.local` or secrets.
