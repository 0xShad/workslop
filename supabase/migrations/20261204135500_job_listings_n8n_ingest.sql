-- Continuous n8n job ingestion support: track last_seen_at for 14-day soft expiration
-- Safe to run multiple times (idempotent).

alter table public.job_listings
  add column if not exists last_seen_at timestamptz not null default now();

create index if not exists idx_job_listings_source_last_seen_active
  on public.job_listings (source_id, last_seen_at)
  where is_active = true;
