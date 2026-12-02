-- Phase 4: Resume Builder & PDF Export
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

-- 2. Resumes table
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  target_role text not null default '',
  template_key text not null default 'clean-ats' check (
    template_key in ('clean-ats', 'modern-minimal')
  ),
  content jsonb not null default '{}'::jsonb,
  pdf_storage_path text null,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resumes_user_updated
  on public.resumes (user_id, updated_at desc);

alter table public.resumes enable row level security;

do $$
begin
  create policy "Users can view own resumes"
    on public.resumes
    for select
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can insert own resumes"
    on public.resumes
    for insert
    to authenticated
    with check ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can update own resumes"
    on public.resumes
    for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can delete own resumes"
    on public.resumes
    for delete
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create trigger resumes_set_updated_at
    before update on public.resumes
    for each row
    execute function public.set_updated_at();
exception when duplicate_object then null;
end $$;

-- 3. Private Supabase Storage bucket for optional PDF snapshots
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

do $$
begin
  create policy "Users can view own resume files"
    on storage.objects
    for select
    to authenticated
    using (
      bucket_id = 'resumes'
      and (select auth.uid())::text = (storage.foldername(name))[1]
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can upload own resume files"
    on storage.objects
    for insert
    to authenticated
    with check (
      bucket_id = 'resumes'
      and (select auth.uid())::text = (storage.foldername(name))[1]
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can update own resume files"
    on storage.objects
    for update
    to authenticated
    using (
      bucket_id = 'resumes'
      and (select auth.uid())::text = (storage.foldername(name))[1]
    )
    with check (
      bucket_id = 'resumes'
      and (select auth.uid())::text = (storage.foldername(name))[1]
    );
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can delete own resume files"
    on storage.objects
    for delete
    to authenticated
    using (
      bucket_id = 'resumes'
      and (select auth.uid())::text = (storage.foldername(name))[1]
    );
exception when duplicate_object then null;
end $$;
