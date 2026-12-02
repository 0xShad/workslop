-- Phase 3: Application Tracker
-- Safe to run multiple times (idempotent, no destructive DROP statements).

-- 1. Ensure updated_at trigger function uses locked search_path
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Applications table
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid null,
  company text not null,
  role_title text not null,
  location text not null default '',
  work_type text not null default '',
  job_url text not null default '',
  salary_range text not null default '',
  status text not null default 'saved' check (
    status in ('saved', 'applied', 'interview', 'offer', 'rejected', 'withdrawn')
  ),
  applied_at timestamptz null,
  next_reminder_at timestamptz null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_applications_user_updated
  on public.applications (user_id, updated_at desc);

create index if not exists idx_applications_user_reminder
  on public.applications (user_id, next_reminder_at)
  where next_reminder_at is not null;

alter table public.applications enable row level security;

do $$
begin
  create policy "Users can view own applications"
    on public.applications
    for select
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can insert own applications"
    on public.applications
    for insert
    to authenticated
    with check ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can update own applications"
    on public.applications
    for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can delete own applications"
    on public.applications
    for delete
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create trigger applications_set_updated_at
    before update on public.applications
    for each row
    execute function public.set_updated_at();
exception when duplicate_object then null;
end $$;

-- 3. Application Activities table
create table if not exists public.application_activities (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_application_activities_app_created
  on public.application_activities (application_id, created_at desc);

create index if not exists idx_application_activities_user_created
  on public.application_activities (user_id, created_at desc);

alter table public.application_activities enable row level security;

do $$
begin
  create policy "Users can view own application activities"
    on public.application_activities
    for select
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can insert own application activities"
    on public.application_activities
    for insert
    to authenticated
    with check (
      (select auth.uid()) = user_id
      and exists (
        select 1
        from public.applications a
        where a.id = application_id
          and a.user_id = (select auth.uid())
      )
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can update own application activities"
    on public.application_activities
    for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can delete own application activities"
    on public.application_activities
    for delete
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;
