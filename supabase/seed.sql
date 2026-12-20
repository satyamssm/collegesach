-- CollegeSach Starter Seed Data (Idempotent)
-- Safe to re-run in the Supabase SQL Editor.
-- Unverified fee and placement figures are intentionally left NULL with
-- data_confidence = 'Needs Official Check' until verified against official circulars.

begin;

-- 1. Seed 24 Core Program Codes (UG & PG)
insert into public.programs (code, name, level, duration_years)
values
  ('MCA', 'Master of Computer Applications', 'PG', 2.0),
  ('MCA-AI', 'MCA in Artificial Intelligence & Data Science', 'PG', 2.0),
  ('BCA', 'Bachelor of Computer Applications', 'UG', 3.0),
  ('BTECH-CSE', 'B.Tech Computer Science & Engineering', 'UG', 4.0),
  ('BTECH-IT', 'B.Tech Information Technology', 'UG', 4.0),
  ('BTECH-ECE', 'B.Tech Electronics & Communication Engineering', 'UG', 4.0),
  ('BTECH-ME', 'B.Tech Mechanical Engineering', 'UG', 4.0),
  ('BTECH-CE', 'B.Tech Civil Engineering', 'UG', 4.0),
  ('BTECH-AI', 'B.Tech Artificial Intelligence & Machine Learning', 'UG', 4.0),
  ('MTECH-CSE', 'M.Tech Computer Science & Engineering', 'PG', 2.0),
  ('MBA', 'Master of Business Administration', 'PG', 2.0),
  ('PGDM', 'Post Graduate Diploma in Management', 'PG', 2.0),
  ('BBA', 'Bachelor of Business Administration', 'UG', 3.0),
  ('BCOM', 'Bachelor of Commerce', 'UG', 3.0),
  ('BCOM-HONS', 'Bachelor of Commerce (Honours)', 'UG', 3.0),
  ('MSC-CS', 'Master of Science in Computer Science', 'PG', 2.0),
  ('BSC-CS', 'Bachelor of Science in Computer Science', 'UG', 3.0),
  ('BSC-IT', 'Bachelor of Science in Information Technology', 'UG', 3.0),
  ('BSC-DS', 'Bachelor of Science in Data Science', 'UG', 3.0),
  ('BPHARM', 'Bachelor of Pharmacy', 'UG', 4.0),
  ('BALLB', 'B.A. LL.B. (Integrated Law)', 'UG', 5.0),
  ('BBALLB', 'B.B.A. LL.B. (Integrated Law)', 'UG', 5.0),
  ('BA-JMC', 'B.A. Journalism & Mass Communication', 'UG', 3.0),
  ('BDES', 'Bachelor of Design', 'UG', 4.0)
on conflict (code) do update
set
  name = excluded.name,
  level = excluded.level,
  duration_years = excluded.duration_years;

-- 2. Seed Initial 5 Universities (Flagged 'Needs Official Check')
insert into public.universities (
  slug,
  name,
  city,
  state,
  institution_type,
  official_url,
  source_type,
  reality_check_summary,
  data_confidence,
  last_verified_at
)
values
  (
    'lovely-professional-university',
    'Lovely Professional University (LPU)',
    'Phagwara',
    'Punjab',
    'Private University',
    'https://www.lpu.in',
    'Official University Portal (Pending Audit)',
    'Starter record queued for official fee schedule, hostel/mess breakup, LPUNEST scholarship slab, and NIRF placement verification.',
    'Needs Official Check',
    null
  ),
  (
    'chandigarh-university',
    'Chandigarh University (CU)',
    'Mohali',
    'Punjab',
    'Private University',
    'https://www.cuchd.in',
    'Official University Portal (Pending Audit)',
    'Starter record queued for official tuition/hostel fee verification, CUCET scholarship terms, and median vs. highest placement disclosure audit.',
    'Needs Official Check',
    null
  ),
  (
    'chitkara-university',
    'Chitkara University',
    'Rajpura',
    'Punjab',
    'Private University',
    'https://www.chitkara.edu.in',
    'Official University Portal (Pending Audit)',
    'Starter record queued for official program fee circulars, residential hostel/mess schedules, and audited placement denominator notes.',
    'Needs Official Check',
    null
  ),
  (
    'amity-university-noida',
    'Amity University',
    'Noida',
    'Uttar Pradesh',
    'Private University',
    'https://www.amity.edu',
    'Official University Portal (Pending Audit)',
    'Starter record queued for Noida campus fee structure verification (non-sponsored vs. sponsored slabs), hostel/mess costs, and NIRF placement disclosures.',
    'Needs Official Check',
    null
  ),
  (
    'galgotias-university',
    'Galgotias University',
    'Greater Noida',
    'Uttar Pradesh',
    'Private University',
    'https://www.galgotiasuniversity.edu.in',
    'Official University Portal (Pending Audit)',
    'Starter record queued for Greater Noida fee schedule, hostel/transport charges, scholarship renewal criteria, and placement outcome verification.',
    'Needs Official Check',
    null
  )
on conflict (slug) do update
set
  name = excluded.name,
  city = excluded.city,
  state = excluded.state,
  institution_type = excluded.institution_type,
  official_url = excluded.official_url,
  source_type = excluded.source_type,
  reality_check_summary = excluded.reality_check_summary
where public.universities.data_confidence = 'Needs Official Check';

-- 3. Link Starter University-Program Offerings (Fees & Placements left NULL until verified)
insert into public.university_programs (
  university_id,
  program_id,
  tuition_annual,
  hostel_annual,
  mess_annual,
  transport_annual,
  one_time_charges,
  eligibility,
  reporting_year,
  median_ctc,
  average_ctc,
  highest_ctc,
  placement_rate,
  denominator_note,
  source_url,
  verified_at
)
select
  u.id,
  p.id,
  null,
  null,
  null,
  null,
  null,
  'Pending official eligibility verification',
  'Pending Official Check',
  null,
  null,
  null,
  null,
  'Placement metrics and eligible batch denominator are pending verification against official disclosures.',
  u.official_url,
  null
from public.universities u
join public.programs p
  on p.code in ('BTECH-CSE', 'MCA', 'BCA', 'MBA')
where u.slug in (
  'lovely-professional-university',
  'chandigarh-university',
  'chitkara-university',
  'amity-university-noida',
  'galgotias-university'
)
on conflict (university_id, program_id) do nothing;

-- 4. Seed Starter Scholarship Audit Placeholders (Waiver % left NULL until verified)
insert into public.scholarships (
  university_id,
  name,
  max_waiver_pct,
  conditions,
  source_url
)
select
  u.id,
  'Official Scholarship Policy (Pending Verification)',
  null,
  'Check official university admission & scholarship circular for current academic year slabs and CGPA renewal conditions.',
  u.official_url
from public.universities u
where u.slug in (
  'lovely-professional-university',
  'chandigarh-university',
  'chitkara-university',
  'amity-university-noida',
  'galgotias-university'
)
on conflict (university_id, name) do nothing;

commit;
