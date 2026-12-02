-- Solar Power Nigeria (SPN) Ambassador Accountability & Post Cross-Check Schema
-- Run this in Supabase SQL Editor for project: ngyouthsdgs-reporting (zzhshcvjmsbzwkxrnufy)

create table if not exists public.spn_staff_users (
  id uuid primary key,
  full_name text not null,
  email text not null unique,
  role_title text not null default 'Campaign Staff',
  password_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists spn_staff_users_email_idx on public.spn_staff_users (email);

create table if not exists public.spn_posts (
  id text primary key,
  reporting_week text not null,
  platform text not null check (platform in ('X', 'LinkedIn', 'Facebook', 'Instagram')),
  title text not null,
  post_url text not null,
  account_handle text not null,
  posted_date text not null,
  created_by text not null,
  created_at timestamptz not null default now()
);

create index if not exists spn_posts_week_idx on public.spn_posts (reporting_week);
create index if not exists spn_posts_platform_idx on public.spn_posts (platform);

create table if not exists public.spn_reports (
  id text primary key,
  submitted_at timestamptz not null default now(),
  reporting_week text not null,
  full_name text not null,
  email text not null,
  ambassador_key text not null,
  state_of_residence text not null,
  is_sample boolean not null default false,
  source text not null default 'form',
  payload jsonb not null
);

create index if not exists spn_reports_week_idx on public.spn_reports (reporting_week);
create index if not exists spn_reports_amb_key_idx on public.spn_reports (ambassador_key);

create table if not exists public.spn_verifications (
  verification_key text primary key,
  spn_post_id text not null,
  ambassador_key text not null,
  ambassador_name text not null,
  ambassador_email text not null,
  reporting_week text not null,
  verified_liked boolean not null default false,
  verified_commented boolean not null default false,
  verified_reshared boolean not null default false,
  status text not null check (status in ('pending', 'verified', 'partial', 'disputed')),
  note text,
  checked_by text not null,
  checked_at timestamptz not null default now()
);

create index if not exists spn_verifications_post_idx on public.spn_verifications (spn_post_id);
create index if not exists spn_verifications_week_idx on public.spn_verifications (reporting_week);

-- Enable Row Level Security
alter table public.spn_staff_users enable row level security;
alter table public.spn_posts enable row level security;
alter table public.spn_reports enable row level security;
alter table public.spn_verifications enable row level security;

drop policy if exists "spn_staff_users_all_access" on public.spn_staff_users;
create policy "spn_staff_users_all_access"
  on public.spn_staff_users
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "spn_posts_all_access" on public.spn_posts;
create policy "spn_posts_all_access"
  on public.spn_posts
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "spn_reports_all_access" on public.spn_reports;
create policy "spn_reports_all_access"
  on public.spn_reports
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "spn_verifications_all_access" on public.spn_verifications;
create policy "spn_verifications_all_access"
  on public.spn_verifications
  for all
  to anon, authenticated
  using (true)
  with check (true);

-- Clean up any previously inserted demo/sample records so production starts blank
delete from public.spn_verifications
where spn_post_id in (
  'SPN-POST-W03-01', 'SPN-POST-W03-02', 'SPN-POST-W03-03', 'SPN-POST-W03-04',
  'SPN-POST-W02-01', 'SPN-POST-W02-02', 'SPN-POST-W01-01', 'SPN-POST-W01-02'
);

delete from public.spn_posts
where id in (
  'SPN-POST-W03-01', 'SPN-POST-W03-02', 'SPN-POST-W03-03', 'SPN-POST-W03-04',
  'SPN-POST-W02-01', 'SPN-POST-W02-02', 'SPN-POST-W01-01', 'SPN-POST-W01-02'
);

delete from public.spn_reports where is_sample = true;
