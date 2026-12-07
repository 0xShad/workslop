-- Security Advisor remediation:
-- 1. Revoke public/anon/authenticated EXECUTE on SECURITY DEFINER trigger function handle_new_user()
-- 2. Pin immutable empty search_path on set_updated_at()

revoke execute on function public.handle_new_user() from public, anon, authenticated;
alter function public.set_updated_at() set search_path = '';
