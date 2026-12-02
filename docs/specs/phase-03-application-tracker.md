# Phase 3 Spec — Application Tracker

## Goal

Ship a full-featured Application Tracker (`/app/applications`) where students and fresh grads can log, organize, update, and follow up on every internship and job application.

## Prerequisites

- Phase 2 complete and QA-passed.

## Scope & Deliverables

### 1. Database Schema & RLS (`supabase/migrations/0002_application_tracker.sql`)
- `applications` (`id`, `user_id`, `job_id` nullable for manual entries, `company`, `role_title`, `location`, `work_type`, `job_url`, `salary_range`, `status` in `('saved','applied','interview','offer','rejected','withdrawn')`, `applied_at`, `next_reminder_at`, `notes`, `created_at`, `updated_at`) — RLS: `auth.uid() = user_id`.
- `application_activities` (`id`, `application_id` references `applications(id)` on delete cascade, `user_id`, `type`, `note`, `created_at`) — RLS: `auth.uid() = user_id`.

### 2. Server Actions & Zod Schemas (`lib/applications/`)
- Create, update, change status, delete application, and log activity notes.
- Strict Zod validation (including safe URL validation for `job_url`).
- Automatically record an activity entry whenever status changes.

### 3. Application Tracker UI (`/app/applications`)
- Summary strip with live counts per stage.
- Search by company/role + filter by status pill.
- Clean list/pipeline view with 1-click status transition pills, detail drawer/sheet for notes, reminder date, and activity timeline.
- "Add Application" spring modal for manual entries.
- Wire Dashboard (`/app`) stats & upcoming reminders directly to real `applications` data.

## Acceptance Criteria

- [ ] Full CRUD + status updates + activity logging persist in Supabase with RLS enforced.
- [ ] Dashboard stats and upcoming reminders reflect live `applications` records.
- [ ] Loading, empty (first-time user), and error states are handled gracefully.
- [ ] Vitest covers application schemas, status transitions, and filter/summary logic.
- [ ] All 5 QA gates pass.
