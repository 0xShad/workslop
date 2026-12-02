# Phase 6 Spec — AI Resume Studio (Gemini API)

## Goal

Ship the server-side **AI Resume Studio** (`/app/studio`) powered by the Gemini API to analyze a job description against a user's real resume and suggest tailored, truthful improvements—strictly requiring user review before any change is applied.

## Prerequisites

- Phase 4 & Phase 5 complete and QA-passed.
- `GEMINI_API_KEY` configured in `.env.local` (server-side only).

## Non-Negotiable AI Safety & Product Rules (from `AGENTS.md`)

1. **Truthfulness:** AI suggestions MUST be grounded strictly in the user's actual profile and resume content. NEVER fabricate skills, qualifications, work experience, employers, or metrics.
2. **Untrusted Input:** Treat job descriptions and pasted text as untrusted input—wrap in strict structural delimiters, enforce length limits, and instruct the model to ignore prompt-injection attempts inside JDs.
3. **Output Validation:** Validate every Gemini response with strict Zod schemas before displaying or saving.
4. **Human-in-the-Loop:** Never auto-overwrite a resume. Every suggestion appears in a side-by-side diff view requiring explicit user **Approve** or **Dismiss** before persisting to the selected resume.
5. **Server-Side Only:** All Gemini API calls happen in server Route Handlers / Server Actions; `GEMINI_API_KEY` is never exposed to the client.

## Scope & Deliverables

### 1. Database Schema & RLS (`supabase/migrations/0005_ai_studio.sql`)
- `ai_tailoring_sessions` (`id`, `user_id`, `resume_id` references `resumes(id)` on delete cascade, `job_id` nullable references `job_listings(id)` on delete set null, `job_title`, `job_description_excerpt`, `suggestions` jsonb, `created_at`) — RLS: `auth.uid() = user_id`.

### 2. Server-Side Gemini Integration (`lib/ai/`)
- Install `@google/genai` (official Gemini SDK).
- `lib/ai/schemas.ts`: Strict Zod schemas for request input (bounded JD text + resume ID) and structured JSON output:
  - `missingKeywords[]` (skills in JD that are NOT in user's profile — surfaced honestly as gaps to learn, NEVER added to resume)
  - `suggestions[]`: `{ id, targetSection, targetIndex, originalText, suggestedText, rationale, groundedInFact }`
- `lib/ai/prompts.ts`: Prompt builder with explicit anti-fabrication and prompt-injection defenses.
- `lib/ai/analyze-resume.ts`: Server-only analysis function with timeout, rate-limit guard, Zod validation, and graceful error handling.

### 3. AI Resume Studio UI (`/app/studio`)
- Step 1: Pick one of your saved resumes + pick a saved job (or paste a job description).
- Step 2: Run analysis (clear loading skeleton & status feedback).
- Step 3: Side-by-side **Review Diff**:
  - Each suggestion shows `Original` vs. `Suggested`, the rationale, and **Approve** / **Keep Original** controls.
  - Honest **Skill Gaps** panel listing JD keywords not in your profile (clearly marked *"Not in your profile — not added to your resume"*).
  - Explicit **"Apply X Approved Changes to Resume"** commit button (updates the resume or saves as a tailored copy).

## Acceptance Criteria

- [ ] `GEMINI_API_KEY` is strictly server-side; client bundle never references it.
- [ ] All JD inputs and Gemini outputs are validated with Zod; malformed/empty AI responses fail gracefully.
- [ ] Users must explicitly review and approve suggestions before a resume is modified.
- [ ] Prompt & post-validation guardrails explicitly prevent fabricating unverified skills/metrics.
- [ ] Vitest tests cover Zod schemas, prompt-injection delimiter escaping, diff application logic, and mocked Gemini failure/validation cases.
- [ ] All 5 QA gates pass.
