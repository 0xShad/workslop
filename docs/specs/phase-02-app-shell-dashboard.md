# Phase 2 Spec — Authenticated App Shell, Dashboard & Theme Toggle

## Goal

Build the calm, mobile-responsive authenticated workspace (`/app/*`) with navigation, light/dark mode toggle, and the `/app` Dashboard showing profile completeness, application overview, reminders, and quick actions.

## Prerequisites

- Phase 1 complete and QA-passed.

## Scope & Deliverables

### 1. Theme Provider & Light/Dark Toggle
- Activate the `.dark` CSS tokens already prepared in `app/globals.css`.
- Add a clean theme toggle (`SunLight` / `HalfMoon` from `iconoir-react`) persisted in `localStorage` with zero flash-of-wrong-theme on reload.

### 2. Authenticated App Shell (`app/app/layout.tsx`)
- Desktop: clean left sidebar (`workslop` logo + navigation for **Dashboard**, **Jobs**, **Resumes**, **AI Studio**, **Applications**, **Profile**, theme toggle, and Sign Out).
- Mobile (`< md`): sticky top bar with logo + hamburger drawer (smooth `motion` spring) — zero horizontal overflow on `360px+` screens.
- Redirects to `/app/onboarding` if `onboarding_completed` is false (with a skip option).

### 3. Dashboard (`/app/page.tsx`)
- Personalized greeting using the user's real profile name.
- **Profile Readiness Card** (shows completion progress across Education, Skills, Projects — links to `/app/profile` to fill gaps).
- **Application Stats Summary** (Saved, Applied, Interview, Offer — real counts from DB, cleanly showing empty state with CTA when 0).
- **Upcoming Reminders** (next interviews/follow-ups from Tracker — empty state when none).
- **Quick Actions** (Add Application, Edit Resume, Explore Jobs).

## Acceptance Criteria

- [ ] `/app` shell renders cleanly on mobile (`360px`) and desktop (`1280px+`) with zero overflow.
- [ ] Light/Dark toggle switches seamlessly across both `/app` and `/` using semantic tokens.
- [ ] Dashboard loads real user profile data server-side with proper loading (`loading.tsx`), error (`error.tsx`), and empty states.
- [ ] Vitest covers dashboard summary/readiness calculation helpers.
- [ ] All 5 QA gates pass.
