-- Add self-assessed skill proficiency levels (10..100) to profiles
-- Safe to run multiple times (idempotent, no DROP statements).

alter table public.profiles
  add column if not exists skill_levels jsonb not null default '{}'::jsonb;
