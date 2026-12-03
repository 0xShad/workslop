-- Feedback submissions table + private screenshot storage bucket with RLS

create table if not exists public.feedback_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('bug', 'suggestion', 'general')),
  title text not null check (char_length(trim(title)) between 3 and 140),
  message text not null check (char_length(trim(message)) between 10 and 3000),
  page_path text not null default '',
  attachment_path text,
  created_at timestamptz not null default now()
);

create index if not exists idx_feedback_submissions_user_created
  on public.feedback_submissions (user_id, created_at desc);

alter table public.feedback_submissions enable row level security;

do $$ begin
  create policy "Users can view their own feedback"
    on public.feedback_submissions for select
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "Users can insert their own feedback"
    on public.feedback_submissions for insert
    to authenticated
    with check ((select auth.uid()) = user_id);
exception when duplicate_object then null; end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'feedback-attachments',
  'feedback-attachments',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

do $$ begin
  create policy "Users can upload own feedback attachments"
    on storage.objects for insert
    to authenticated
    with check (
      bucket_id = 'feedback-attachments'
      and (storage.foldername(name))[1] = (select auth.uid())::text
    );
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "Users can view own feedback attachments"
    on storage.objects for select
    to authenticated
    using (
      bucket_id = 'feedback-attachments'
      and (storage.foldername(name))[1] = (select auth.uid())::text
    );
exception when duplicate_object then null; end $$;
