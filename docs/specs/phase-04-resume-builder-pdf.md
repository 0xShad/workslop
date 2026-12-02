# Phase 4 Spec — Resume Builder & PDF Export

## Goal

Build a clean, recruiter-readable Resume Builder (`/app/resumes` and `/app/resumes/[id]`) grounded in the user's real profile data, with live visual preview, multiple tailored versions, and crisp PDF export.

## Prerequisites

- Phase 1 & Phase 2 complete and QA-passed.

## Scope & Deliverables

### 1. Database Schema & Storage (`supabase/migrations/0003_resumes.sql`)
- `resumes` (`id`, `user_id`, `title`, `target_role`, `template_key` default `'clean-ats'`, `content` jsonb validated by Zod, `pdf_storage_path` nullable, `is_primary` boolean, `created_at`, `updated_at`) — RLS: `auth.uid() = user_id`.
- Supabase Storage private bucket `resumes` with RLS policy restricting read/write/delete to `auth.uid()::text = (storage.foldername(name))[1]`.

### 2. Structured Resume Schema (`lib/resumes/schema.ts`)
- Strict Zod schema for resume `content`:
  - `contact` (fullName, email, phone, location, links)
  - `summary` (optional short summary)
  - `education[]`
  - `experience[]` (internships, projects, org roles with bullets)
  - `skills[]` (grouped or flat)
- Seed new resumes directly from the user's real `profiles` + `profile_experiences` data (never invented placeholder experience).

### 3. Visual Editor & Live Preview (`/app/resumes/[id]`)
- Split-pane editor (stacked tabs on mobile: `Edit` / `Preview`).
- Reorder sections/bullets, edit content inline, auto-save or explicit save with status indicator.
- Clean ATS-friendly print/PDF stylesheet (`@media print` + dedicated printable view or client/server PDF export) that produces crisp, selectable text PDFs without layout clipping.
- Optional snapshot upload to private Supabase Storage bucket.

## Acceptance Criteria

- [ ] Users can create, duplicate, edit, set primary, and delete resumes under strict RLS.
- [ ] New resumes pre-fill from the user's real profile data.
- [ ] Live preview matches exported PDF cleanly with readable typography and proper margins.
- [ ] Mobile users can edit and preview comfortably without horizontal overflow.
- [ ] Vitest covers resume Zod schema, profile-to-resume mapping, and sanitization.
- [ ] All 5 QA gates pass.
