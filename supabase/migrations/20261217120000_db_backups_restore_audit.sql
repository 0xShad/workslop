-- Additive restore audit & user storage file count columns for public.db_backups.
-- Idempotent and backwards-compatible with existing v1 backup rows.

alter table public.db_backups
  add column if not exists storage_file_count integer not null default 0,
  add column if not exists last_restored_at timestamptz null,
  add column if not exists last_restored_by uuid null references auth.users(id) on delete set null,
  add column if not exists restore_count integer not null default 0;
