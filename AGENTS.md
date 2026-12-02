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

- **UI & interactions:** Use the `apple-design` skill and `motion` (`bounce: 0` critically damped springs, shared-element `layoutId` pills, spring modals/drawers, `prefers-reduced-motion`) across all UI components so interfaces feel alive and never plain. Use semantic light/dark CSS tokens (`#f2f1ee` / `#1c1c1e` canvas, `#ffffff` / `#2a2a2d` `rounded-[22px]` cards, Cobalt `#2563eb` accents) and `iconoir-react` icons.
- **Engineering:** Use the Matt Pocock skills (`grill-with-docs`, `prototype`, `to-spec`, `to-tickets`, `implement`, `implement-spec`, `tdd`, `code-review`, `diagnosing-bugs`, `retro`) for planning, implementation, testing, debugging, and reviews.
- **Git branching & commits:** Create a dedicated feature/phase branch (`feat/<slug>`) off `main` whenever building a feature or phase. Only commit after QA passes all 5 gates, using grouped atomic Conventional Commits (`feat:`, `fix:`, `chore:`, `style:`, `test:`, `docs:`), then merge into `main` (`--no-ff`) and delete the merged branch.

### Issue tracker

Local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context (`GLOSSARY.md` + `docs/adr/` at repo root). See `docs/agents/domain.md`.
