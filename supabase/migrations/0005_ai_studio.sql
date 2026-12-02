-- Phase 6: AI Resume Studio (Gemini API)
-- Safe to run multiple times (idempotent, no destructive DROP statements).

create table if not exists public.ai_tailoring_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid not null references public.resumes(id) on delete cascade,
  job_id uuid null references public.job_listings(id) on delete set null,
  job_title text not null default '',
  job_description_excerpt text not null default '',
  suggestions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_tailoring_sessions_user_created
  on public.ai_tailoring_sessions (user_id, created_at desc);

create index if not exists idx_ai_tailoring_sessions_resume_id
  on public.ai_tailoring_sessions (resume_id);

alter table public.ai_tailoring_sessions enable row level security;

do $$
begin
  create policy "Users can view own ai tailoring sessions"
    on public.ai_tailoring_sessions
    for select
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can insert own ai tailoring sessions"
    on public.ai_tailoring_sessions
    for insert
    to authenticated
    with check (
      (select auth.uid()) = user_id
      and exists (
        select 1
        from public.resumes r
        where r.id = resume_id
          and r.user_id = (select auth.uid())
      )
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can update own ai tailoring sessions"
    on public.ai_tailoring_sessions
    for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can delete own ai tailoring sessions"
    on public.ai_tailoring_sessions
    for delete
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;
