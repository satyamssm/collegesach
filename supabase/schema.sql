-- CollegeSach Supabase Schema
-- Supports 50+ universities, 20+ programs, consent-first enquiries, and official-source sync review queue.

create extension if not exists pgcrypto;

-- 1. Universities
create table if not exists public.universities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  city text not null,
  state text not null,
  institution_type text not null,
  official_url text not null default '',
  source_type text not null default 'Official Disclosure',
  reality_check_summary text not null default '',
  data_confidence text not null default 'Sample Placeholder'
    check (data_confidence in ('Sample Placeholder', 'Needs Official Check', 'Partially Verified', 'Officially Verified', 'Verified')),
  last_verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2. Programs (supports 20+ UG/PG/Diploma programs)
create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  level text not null default 'UG'
    check (level in ('UG', 'PG', 'Diploma', 'Doctorate')),
  duration_years numeric(3, 1) not null default 3.0
);

-- 3. University-Program Offerings (fees, eligibility, verified placement outcomes)
create table if not exists public.university_programs (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  tuition_annual integer check (tuition_annual is null or tuition_annual >= 0),
  hostel_annual integer check (hostel_annual is null or hostel_annual >= 0),
  mess_annual integer check (mess_annual is null or mess_annual >= 0),
  transport_annual integer check (transport_annual is null or transport_annual >= 0),
  one_time_charges integer check (one_time_charges is null or one_time_charges >= 0),
  eligibility text not null default '',
  reporting_year text not null default '',
  median_ctc numeric(6, 2),
  average_ctc numeric(6, 2),
  highest_ctc numeric(6, 2),
  placement_rate numeric(5, 2),
  denominator_note text not null default '',
  source_url text not null default '',
  verified_at timestamptz,
  unique (university_id, program_id)
);

-- 4. Scholarships
create table if not exists public.scholarships (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  name text not null,
  max_waiver_pct integer check (max_waiver_pct is null or (max_waiver_pct between 0 and 100)),
  conditions text not null default '',
  source_url text not null default '',
  unique (university_id, name)
);

-- 5. Consent-First Student Enquiries
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  program_id uuid references public.programs(id) on delete set null,
  student_name text not null,
  contact text not null,
  question text not null default '',
  consented_at timestamptz not null,
  status text not null default 'new'
    check (status in ('new', 'reviewed', 'shared', 'deleted')),
  created_at timestamptz not null default now()
);

-- 6. Automated Official-Source Sync Review Queue
create table if not exists public.sync_queue (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  source_url text not null,
  fetched_hash text not null,
  proposed_payload jsonb not null,
  diff_summary text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  fetched_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- Indexes for fast filtering, sorting, joins, and admin review queues
create index if not exists idx_universities_slug on public.universities (slug);
create index if not exists idx_universities_state on public.universities (state);
create index if not exists idx_universities_last_verified on public.universities (last_verified_at desc);

create index if not exists idx_programs_code on public.programs (code);

create index if not exists idx_uni_programs_university on public.university_programs (university_id);
create index if not exists idx_uni_programs_program on public.university_programs (program_id);
create index if not exists idx_uni_programs_tuition on public.university_programs (tuition_annual);

create index if not exists idx_scholarships_university on public.scholarships (university_id);

create index if not exists idx_enquiries_university_created on public.enquiries (university_id, created_at desc);
create index if not exists idx_enquiries_status on public.enquiries (status);

create index if not exists idx_sync_queue_status_fetched on public.sync_queue (status, fetched_at desc);
create index if not exists idx_sync_queue_university on public.sync_queue (university_id);

-- Row Level Security (RLS)
alter table public.universities enable row level security;
alter table public.programs enable row level security;
alter table public.university_programs enable row level security;
alter table public.scholarships enable row level security;
alter table public.enquiries enable row level security;
alter table public.sync_queue enable row level security;

-- Public read access for published catalog tables
drop policy if exists "Public read universities" on public.universities;
create policy "Public read universities"
  on public.universities for select
  using (true);

drop policy if exists "Public read programs" on public.programs;
create policy "Public read programs"
  on public.programs for select
  using (true);

drop policy if exists "Public read university_programs" on public.university_programs;
create policy "Public read university_programs"
  on public.university_programs for select
  using (true);

drop policy if exists "Public read scholarships" on public.scholarships;
create policy "Public read scholarships"
  on public.scholarships for select
  using (true);

-- Enquiries: allow anonymous opt-in insert ONLY when consented_at is explicitly set;
-- reading/managing enquiries and sync_queue happens via server service_role key.
drop policy if exists "Public insert consented enquiries" on public.enquiries;
create policy "Public insert consented enquiries"
  on public.enquiries for insert
  with check (consented_at is not null);
