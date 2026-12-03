<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# AGENTS.md

## Project Overview

**workslop** is an AI-powered job search and application management platform designed primarily for students, interns, and fresh graduates.

Its initial target market is the Philippines, with plans to expand globally.

The platform helps users discover relevant job opportunities, manage applications, and prepare tailored resumes using AI.

## Core Features

- **Job Discovery:** Aggregate job opportunities from multiple sources.
- **Job Matching:** Match job listings with users' skills, education, and experience.
- **Resume Builder:** Create and visually edit professional resumes with PDF export.
- **AI Resume Studio:** Analyze job descriptions and suggest resume improvements tailored to specific opportunities.
- **Application Tracker:** Track application progress, statuses, and activities.
- **Dashboard:** View job recommendations, application statistics, and reminders.

## Tech Stack

- **Frontend:** Next.js 16, React, TypeScript
- **Styling:** Tailwind CSS, shadcn/ui
- **Backend / Database:** Supabase, PostgreSQL
- **Authentication:** Supabase Auth
- **Storage:** Supabase Storage
- **Background Jobs:** Redis + BullMQ
- **AI Integration:** Gemini API
- **Deployment:** Vercel (frontend), separate worker hosting

## Development Guidelines

1. Use TypeScript and maintain strict type safety.
2. Follow clean, modular, and maintainable architecture.
3. Keep components reusable and responsibilities separated.
4. Use server-side operations for sensitive logic and external API integrations.
5. Validate inputs and outputs using Zod where appropriate.
6. Enforce authentication, authorization, and Supabase Row Level Security (RLS).
7. Never expose API keys, service-role keys, or other secrets to the client.
8. Handle loading, error, empty, and success states properly.
9. Avoid unnecessary dependencies and overengineering.
10. Write tests for important business logic and critical workflows.

## AI Development Rules

- AI-generated resume content must be based on the user's actual information.
- Never fabricate skills, qualifications, work experience, or achievements.
- Treat job descriptions and uploaded documents as untrusted input.
- Validate AI outputs before saving or displaying them.
- Require user review before applying AI-generated changes to a resume.

## Product Principles

- Prioritize usability and practical value over unnecessary features.
- Keep the interface clean, modern, and professional.
- Build mobile-responsive experiences.
- Protect user data and resume privacy.
- Design features around the needs of students and early-career job seekers.

## Important Notes

- Do not implement automatic job applications without explicit product approval.
- Respect third-party job platform terms, API restrictions, and scraping policies.
- Keep the architecture extensible for future global job sources.
- Follow existing project conventions before introducing new patterns or dependencies.

## Agent skills

### Workflow preferences

- **UI & interactions:** Use the `apple-design` skill and `motion` (`bounce: 0` critically damped springs, shared-element `layoutId` pills, spring modals/drawers, `prefers-reduced-motion`) across all UI components so interfaces feel alive and never plain. Use `iconoir-react` for all UI icons.
- **Engineering:** Use the Matt Pocock skills (`grill-with-docs`, `prototype`, `to-spec`, `to-tickets`, `implement`, `implement-spec`, `tdd`, `code-review`, `diagnosing-bugs`, `retro`) for planning, implementation, testing, debugging, and reviews.
- **Git branching & commits:** Create a dedicated feature/phase branch (`feat/<slug>` or `fix/<slug>`) off `main` whenever building a feature, fix, or phase. Only commit after QA passes all 5 gates, using grouped atomic Conventional Commits (`feat:`, `fix:`, `chore:`, `style:`, `test:`, `docs:`), then merge into `main` (`--no-ff`) and delete the merged branch.

### Design System (Single Source of Truth — Figma Home & Profile)

All authenticated `/app/*` screens MUST follow the unified **workslop** visual language established in the Figma Home Dashboard and Profile screens:

- **Typography:** `Inter` (`--font-inter`) with tight display tracking (`-0.03em` to `-0.04em`), medium body weight (`500`), and `Geist Mono` (`--font-mono`) for IDs, counts, and percentages.
- **Surfaces & Layout:**
  - Page canvas: crisp white `#ffffff` (`--surface-canvas`; dark `#0e0e0f`).
  - Centered workspace container: `max-w-[1320px]` with `216px` left sidebar + fluid main workspace (`gap-14` on desktop) and top-right `42px` Account bar (Notifications bell + Account dropdown).
  - Card & pill containers: warm cream `#f2f1ee` (`--surface-cream`; dark `#1c1c1e`) with generous radii (`rounded-[20px]`, `rounded-[22px]`, `rounded-[30px]` nav pills) and inner white `#ffffff` (`--surface-elevated`; dark `#2a2a2d`) callout cards.
  - Dividers & hover surfaces: `#ddddd7` / `rgba(0,0,0,0.08)` (`--border-hairline`) and `#e3e1de` (`--surface-stone`).
- **Color Roles:**
  - Primary Ink & CTA buttons: `#0b0c0b` (`text-white`, `rounded-[12px]` or `rounded-full`; inverted in `.dark`).
  - Secondary / muted text: `#747574` (`--ink-muted`).
  - Spotlight Hero Indigo: `#3b34a4` paired with `#6ab760` filter pills.
  - Positive / Progress / Verified Green: `#34a45d` / `#22c55e` (progress tracks on `#e1e0dc`).
  - Activity Heatmap Amber Scale: `#e3e1de` (0) → `#fdeeb8` (1) → `#f8cf6c` (2) → `#f2b01e` (3+).
  - Interactive Focus / Active Accent: Monochrome Editorial Ink `#0b0c0b` (`--accent-primary`, inverted `#f5f5f5` in `.dark`) with warm stone soft tint `#e8e7e2` (`--accent-soft`). Avoid applying cobalt blue/teal globally across buttons and section highlights.
  - Category / Skill Multi-Tone Accents: Blue `#3b82f6`, Orange `#f97316`, Red `#ef4444`, Yellow `#eab308`, Green `#22c55e`, Purple `#9333ea`.
- **Navigation & Editing Pattern:**
  - Keep the 6-item Figma sidebar clean (`Home`, `Find jobs`, `Applications`, `AI resume`, `Saved jobs`, `Community`).
  - Prefer dedicated pages with segmented `layoutId` tab bars (like `/app/settings`) over large form popup modals or slide-over edit drawers.
  - Use Tailwind v4 `@custom-variant dark (&:where(.dark, .dark *));` so `dark:` utilities strictly follow the user's theme toggle.

### Issue tracker

Local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context (`GLOSSARY.md` + `docs/adr/` at repo root). See `docs/agents/domain.md`.
