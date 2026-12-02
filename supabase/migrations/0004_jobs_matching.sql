-- Phase 5: Job Discovery & Profile Matching
-- Safe to run multiple times (idempotent, no destructive DROP statements).

-- 1. Job Sources table (extensible for PH & global sanctioned APIs / curated feeds)
create table if not exists public.job_sources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  region text not null default 'PH',
  enabled boolean not null default true,
  last_synced_at timestamptz null,
  created_at timestamptz not null default now()
);

alter table public.job_sources enable row level security;

do $$
begin
  create policy "Authenticated users can view job sources"
    on public.job_sources
    for select
    to authenticated
    using (true);
exception when duplicate_object then null;
end $$;

-- 2. Job Listings table (authenticated read on active listings; writes restricted to service_role)
create table if not exists public.job_listings (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.job_sources(id) on delete cascade,
  external_id text not null,
  title text not null,
  company text not null,
  location text not null default '',
  country_code text not null default 'PH',
  work_mode text not null check (work_mode in ('onsite', 'hybrid', 'remote')),
  employment_type text not null check (
    employment_type in ('internship', 'ojt', 'full_time', 'part_time', 'contract')
  ),
  salary_min integer null,
  salary_max integer null,
  currency text not null default 'PHP',
  required_skills text[] not null default '{}',
  nice_to_have_skills text[] not null default '{}',
  description text not null default '',
  apply_url text not null default '',
  posted_at timestamptz not null default now(),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (source_id, external_id)
);

create index if not exists idx_job_listings_active_posted
  on public.job_listings (is_active, posted_at desc);

create index if not exists idx_job_listings_country_mode_type
  on public.job_listings (country_code, work_mode, employment_type);

alter table public.job_listings enable row level security;

do $$
begin
  create policy "Authenticated users can view active job listings"
    on public.job_listings
    for select
    to authenticated
    using (is_active = true);
exception when duplicate_object then null;
end $$;

-- 3. Saved Jobs table (strictly scoped to the authenticated user)
create table if not exists public.saved_jobs (
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid not null references public.job_listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create index if not exists idx_saved_jobs_user_created
  on public.saved_jobs (user_id, created_at desc);

alter table public.saved_jobs enable row level security;

do $$
begin
  create policy "Users can view own saved jobs"
    on public.saved_jobs
    for select
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can insert own saved jobs"
    on public.saved_jobs
    for insert
    to authenticated
    with check ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  create policy "Users can delete own saved jobs"
    on public.saved_jobs
    for delete
    to authenticated
    using ((select auth.uid()) = user_id);
exception when duplicate_object then null;
end $$;

-- 4. Index on applications(user_id, job_id) for fast duplicate checks when saving jobs to tracker
create index if not exists idx_applications_user_job
  on public.applications (user_id, job_id)
  where job_id is not null;

-- 5. Seed curated Philippine job source & 8 realistic early-career PH listings (idempotent)
insert into public.job_sources (slug, name, region, enabled, last_synced_at)
values ('ph-curated', 'workslop Curated PH', 'PH', true, now())
on conflict (slug) do nothing;

insert into public.job_listings (
  source_id,
  external_id,
  title,
  company,
  location,
  country_code,
  work_mode,
  employment_type,
  salary_min,
  salary_max,
  currency,
  required_skills,
  nice_to_have_skills,
  description,
  apply_url,
  posted_at,
  is_active
)
select
  s.id,
  seed.external_id,
  seed.title,
  seed.company,
  seed.location,
  'PH',
  seed.work_mode,
  seed.employment_type,
  seed.salary_min,
  seed.salary_max,
  'PHP',
  seed.required_skills,
  seed.nice_to_have_skills,
  seed.description,
  seed.apply_url,
  seed.posted_at,
  true
from public.job_sources s
cross join (
  values
    (
      'ph-fe-intern-bgc',
      'Frontend Engineering Intern (React & TypeScript)',
      'Maya Labs PH',
      'BGC, Taguig, Metro Manila',
      'hybrid',
      'internship',
      15000,
      20000,
      array['React', 'TypeScript', 'Tailwind CSS', 'HTML', 'CSS', 'Git'],
      array['Next.js', 'Figma', 'REST APIs'],
      'Join our consumer web squad in BGC to build accessible, high-craft UI flows for millions of Filipino users. You will pair with senior frontend engineers on real React and TypeScript features, participate in design reviews, and ship production code with mentorship throughout your internship.',
      'https://careers.maya.ph',
      now() - interval '1 day'
    ),
    (
      'ph-fs-freshgrad-makati',
      'Junior Full-Stack Engineer (Fresh Grad)',
      'PayFlow Southeast Asia',
      'Makati City, Metro Manila',
      'hybrid',
      'full_time',
      42000,
      55000,
      array['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'SQL', 'Git'],
      array['Next.js', 'Docker', 'Supabase'],
      'Designed for 2025–2026 Computer Science, IT, and Computer Engineering graduates ready to own features end-to-end. You will build merchant dashboards in React/TypeScript, design clean PostgreSQL schemas, and write reliable API endpoints alongside a supportive product engineering team.',
      'https://payflow.ph/careers',
      now() - interval '2 days'
    ),
    (
      'ph-be-ojt-ortigas',
      'Backend Developer OJT (Node.js & APIs)',
      'CloudBridge PH',
      'Ortigas Center, Pasig, Metro Manila',
      'onsite',
      'ojt',
      12000,
      16000,
      array['JavaScript', 'Node.js', 'SQL', 'REST APIs', 'Git'],
      array['PostgreSQL', 'TypeScript', 'Redis'],
      'Complete your 400–600 hour university OJT building real logistics APIs in Ortigas. You will help implement REST endpoints, write integration tests, and learn database indexing and production observability with direct supervision from our backend leads.',
      'https://cloudbridge.ph/internships',
      now() - interval '3 days'
    ),
    (
      'ph-uiux-intern-remote',
      'Product & UI/UX Design Intern',
      'Studio Haraya',
      'Remote (Philippines)',
      'remote',
      'internship',
      14000,
      18000,
      array['Figma', 'UI Design', 'Wireframing', 'Prototyping', 'User Research'],
      array['Design Systems', 'HTML', 'CSS'],
      'Work remotely with our Manila and Cebu design team crafting web and mobile products for early-stage startups. You will translate user interviews into clean Figma wireframes, maintain component libraries, and collaborate closely with frontend engineers.',
      'https://studioharaya.ph/careers',
      now() - interval '4 days'
    ),
    (
      'ph-data-freshgrad-bgc',
      'Associate Data Analyst (Fresh Grad)',
      'MetroPulse Analytics',
      'BGC, Taguig, Metro Manila',
      'hybrid',
      'full_time',
      35000,
      45000,
      array['SQL', 'Python', 'Excel', 'Data Visualization'],
      array['Power BI', 'Tableau', 'PostgreSQL', 'Pandas'],
      'Turn raw retail and fintech datasets into clear weekly recommendations for leadership. Ideal for fresh graduates in Statistics, Data Science, Industrial Engineering, or Economics who enjoy writing clean SQL queries and telling honest stories with data.',
      'https://metropulse.ph/jobs',
      now() - interval '5 days'
    ),
    (
      'ph-qa-ojt-cebu',
      'QA Automation & Software Testing OJT',
      'Visayas Tech Collective',
      'Cebu IT Park, Cebu City',
      'hybrid',
      'ojt',
      12000,
      15000,
      array['Software Testing', 'Bug Tracking', 'JavaScript', 'Git'],
      array['Playwright', 'TypeScript', 'Postman', 'SQL'],
      'Kickstart your engineering career in Cebu IT Park by learning both exploratory QA and automated browser testing. You will author test plans, triage regressions with developers, and write Playwright end-to-end checks for SaaS releases.',
      'https://visayastech.ph/careers',
      now() - interval '6 days'
    ),
    (
      'ph-mobile-freshgrad-remote',
      'Junior Mobile Developer (React Native)',
      'Konekta Digital',
      'Remote (Philippines)',
      'remote',
      'full_time',
      40000,
      52000,
      array['React Native', 'TypeScript', 'JavaScript', 'REST APIs', 'Git'],
      array['React', 'Firebase', 'GraphQL'],
      'Build fast, offline-resilient mobile experiences for Filipino commuters and micro-entrepreneurs. Remote-first across the Philippines with quarterly Manila meetups, structured code reviews, and a dedicated learning stipend.',
      'https://konektadigital.ph/careers',
      now() - interval '7 days'
    ),
    (
      'ph-devops-intern-makati',
      'Cloud & DevOps Engineering Intern',
      'IslaCloud Systems',
      'Makati City, Metro Manila',
      'hybrid',
      'internship',
      16000,
      22000,
      array['Linux', 'Git', 'Docker', 'CI/CD'],
      array['AWS', 'Terraform', 'Bash', 'Python'],
      'Gain hands-on infrastructure experience maintaining containerized microservices and GitHub Actions pipelines. You will shadow SREs on deployment automation, monitoring alerts, and security hygiene.',
      'https://islacloud.ph/internships',
      now() - interval '8 days'
    )
) as seed(
  external_id,
  title,
  company,
  location,
  work_mode,
  employment_type,
  salary_min,
  salary_max,
  required_skills,
  nice_to_have_skills,
  description,
  apply_url,
  posted_at
)
where s.slug = 'ph-curated'
on conflict (source_id, external_id) do nothing;
