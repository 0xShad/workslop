-- Phase 1: Foundation, Auth, Early Access & Student Profile
-- Safe to run multiple times (idempotent).

-- 1. Helper trigger function for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Early Access Signups (public landing page waitlist)
create table if not exists public.early_access_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  stage text check (stage is null or stage in ('student_intern', 'fresh_grad', 'early_career')),
  created_at timestamptz not null default now()
);

alter table public.early_access_signups enable row level security;

drop policy if exists "Allow anonymous early access insert" on public.early_access_signups;
create policy "Allow anonymous early access insert"
  on public.early_access_signups
  for insert
  to anon, authenticated
  with check (true);

-- Note: No SELECT, UPDATE, or DELETE policies for anon/authenticated.
-- Only service_role (which bypasses RLS) can read or manage early_access_signups.

-- 3. Student / Fresh-Grad Profiles (single source of truth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  career_stage text check (career_stage is null or career_stage in ('student_intern', 'fresh_grad', 'early_career')),
  university text not null default '',
  degree text not null default '',
  graduation_year integer check (graduation_year is null or (graduation_year >= 1990 and graduation_year <= 2040)),
  location text not null default '',
  target_roles text[] not null default '{}',
  skills text[] not null default '{}',
  bio text not null default '',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can delete own profile" on public.profiles;
create policy "Users can delete own profile"
  on public.profiles
  for delete
  to authenticated
  using (auth.uid() = id);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- 4. Profile Experiences (Projects, Internships, Work, Student Orgs)
create table if not exists public.profile_experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('project', 'internship', 'work', 'org')),
  title text not null,
  organization text not null default '',
  start_date text not null default '',
  end_date text not null default '',
  bullets text[] not null default '{}',
  skills_used text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profile_experiences_user_created
  on public.profile_experiences (user_id, created_at desc);

alter table public.profile_experiences enable row level security;

drop policy if exists "Users can view own experiences" on public.profile_experiences;
create policy "Users can view own experiences"
  on public.profile_experiences
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own experiences" on public.profile_experiences;
create policy "Users can insert own experiences"
  on public.profile_experiences
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own experiences" on public.profile_experiences;
create policy "Users can update own experiences"
  on public.profile_experiences
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own experiences" on public.profile_experiences;
create policy "Users can delete own experiences"
  on public.profile_experiences
  for delete
  to authenticated
  using (auth.uid() = user_id);

drop trigger if exists profile_experiences_set_updated_at on public.profile_experiences;
create trigger profile_experiences_set_updated_at
  before update on public.profile_experiences
  for each row
  execute function public.set_updated_at();

-- 5. Auto-create profile row when a new auth.users record is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
