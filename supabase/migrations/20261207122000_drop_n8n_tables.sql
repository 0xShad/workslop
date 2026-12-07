-- Remove n8n auto-generated tables from public schema while strictly preserving workslop's 11 tables.
-- Safe to run multiple times (idempotent).

do $$
declare
  rec record;
begin
  for rec in
    select tablename
    from pg_tables
    where schemaname = 'public'
      and tablename not in (
        'early_access_signups',
        'profiles',
        'profile_experiences',
        'applications',
        'application_activities',
        'resumes',
        'job_sources',
        'job_listings',
        'saved_jobs',
        'ai_tailoring_sessions',
        'feedback_submissions'
      )
  loop
    execute format('drop table if exists public.%I cascade', rec.tablename);
  end loop;
end $$;
