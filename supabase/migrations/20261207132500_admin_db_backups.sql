-- Admin Database Backups metadata table + private Supabase Storage bucket
-- Safe to run multiple times (idempotent).
-- Note: RLS is enabled with NO anon/authenticated policies — strictly service_role access only.

create table if not exists public.db_backups (
  id uuid primary key default gen_random_uuid(),
  backup_type text not null check (backup_type in ('full', 'differential')),
  period_month text not null,
  base_backup_id uuid null references public.db_backups(id) on delete set null,
  storage_path text not null unique,
  file_size_bytes integer not null default 0,
  row_count integer not null default 0,
  table_counts jsonb not null default '{}'::jsonb,
  checksum_sha256 text not null default '',
  status text not null default 'completed' check (status in ('completed', 'failed')),
  trigger_source text not null default 'cron' check (trigger_source in ('cron', 'manual')),
  triggered_by uuid null references auth.users(id) on delete set null,
  error_message text null,
  last_downloaded_at timestamptz null,
  last_downloaded_by uuid null references auth.users(id) on delete set null,
  download_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_db_backups_period_type_created
  on public.db_backups (period_month, backup_type, created_at desc);

create index if not exists idx_db_backups_created_desc
  on public.db_backups (created_at desc);

alter table public.db_backups enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'db-backups',
  'db-backups',
  false,
  52428800,
  array['application/gzip', 'application/x-gzip', 'application/json', 'application/octet-stream']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
