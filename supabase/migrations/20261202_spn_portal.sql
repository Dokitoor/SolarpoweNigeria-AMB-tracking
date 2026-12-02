-- Solar Power Nigeria (SPN) Ambassador Accountability & Post Cross-Check Schema
-- Run this in Supabase SQL Editor for project: ngyouthsdgs-reporting (zzhshcvjmsbzwkxrnufy)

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
alter table public.spn_posts enable row level security;
alter table public.spn_reports enable row level security;
alter table public.spn_verifications enable row level security;

-- Allow the Next.js server API routes (using the project publishable/anon key) to read & write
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

-- Seed initial Solar Power Nigeria campaign posts for Weeks 1–3
insert into public.spn_posts (id, reporting_week, platform, title, post_url, account_handle, posted_date, created_by, created_at)
values
  ('SPN-POST-W03-01', 'Week 3', 'X', 'Solar for Rural Health Clinics — Week 3 Thread', 'https://x.com/SolarPowerNG/status/1854901001', '@SolarPowerNG', '2026-11-04', 'SPN Campaign Desk', '2026-11-04T09:00:00.000Z'),
  ('SPN-POST-W03-02', 'Week 3', 'LinkedIn', 'How Clean Energy Powers Primary Healthcare in Nigeria', 'https://linkedin.com/posts/solarpowernigeria-phc-solar-impact', 'Solar Power Nigeria', '2026-11-05', 'SPN Campaign Desk', '2026-11-05T10:30:00.000Z'),
  ('SPN-POST-W03-03', 'Week 3', 'Instagram', 'Reel: Vaccine Cold Chain Uptime with Solar PV', 'https://instagram.com/reel/SPNHealthColdChain', '@solarpowernigeria', '2026-11-06', 'SPN Campaign Desk', '2026-11-06T12:15:00.000Z'),
  ('SPN-POST-W03-04', 'Week 3', 'Facebook', 'Community Solar Spotlight: Enugu & Kano Health Posts', 'https://facebook.com/SolarPowerNigeria/posts/901234', 'Solar Power Nigeria', '2026-11-07', 'SPN Campaign Desk', '2026-11-07T14:00:00.000Z'),
  ('SPN-POST-W02-01', 'Week 2', 'X', 'PAYGo Solar Financing Myths vs Facts', 'https://x.com/SolarPowerNG/status/1853802100', '@SolarPowerNG', '2026-10-29', 'SPN Campaign Desk', '2026-10-29T11:00:00.000Z'),
  ('SPN-POST-W02-02', 'Week 2', 'LinkedIn', 'Unlocking Youth Clean Energy Micro-Loans Across States', 'https://linkedin.com/posts/solarpowernigeria-paygo-financing', 'Solar Power Nigeria', '2026-10-31', 'SPN Campaign Desk', '2026-10-31T09:45:00.000Z'),
  ('SPN-POST-W01-01', 'Week 1', 'Instagram', 'Solar for Schools: Evening Study Access Carousel', 'https://instagram.com/p/SPNSolarSchools01', '@solarpowernigeria', '2026-10-24', 'SPN Campaign Desk', '2026-10-24T13:20:00.000Z'),
  ('SPN-POST-W01-02', 'Week 1', 'Facebook', 'SDG 7 Youth Advocacy Kickoff Announcement', 'https://facebook.com/SolarPowerNigeria/posts/884120', 'Solar Power Nigeria', '2026-10-25', 'SPN Campaign Desk', '2026-10-25T16:00:00.000Z')
on conflict (id) do nothing;
