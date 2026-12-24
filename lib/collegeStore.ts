import {
  College,
  CourseName,
  CourseOffering,
  DataConfidence,
  InstitutionType,
  RegionState,
  SAMPLE_COLLEGES,
  Scholarship,
} from "@/data/colleges";
import {
  createBrowserSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import type {
  ProgramRow,
  ScholarshipRow,
  UniversityJoinedRow,
} from "@/lib/supabase/types";

export const COLLEGES_STORAGE_KEY = "collegesach_colleges_v1";
export const COLLEGES_UPDATED_EVENT = "collegesach:colleges-updated";

interface StoredCollegeOverrides {
  version: 1;
  upserts: College[];
  deletedSlugs: string[];
}

const VALID_STATES = new Set<RegionState>([
  "Punjab",
  "Haryana",
  "Delhi NCR",
  "Chandigarh",
]);

const VALID_CONFIDENCE = new Set<DataConfidence>([
  "Sample Placeholder",
  "Needs Official Check",
  "Partially Verified",
  "Officially Verified",
  "Verified",
]);

const VALID_COURSES = new Set<CourseName>(["MCA", "BCA", "B.Tech", "MBA"]);

function mapCourseName(code: string): CourseName {
  if (VALID_COURSES.has(code as CourseName)) {
    return code as CourseName;
  }
  const lower = code.trim().toLowerCase();
  if (lower.startsWith("mca")) return "MCA";
  if (lower.startsWith("bca")) return "BCA";
  if (lower.startsWith("b.tech") || lower.startsWith("btech")) return "B.Tech";
  if (lower.startsWith("mba") || lower === "pgdm") return "MBA";
  return "B.Tech";
}

function mapRegionState(raw: string): RegionState {
  if (VALID_STATES.has(raw as RegionState)) {
    return raw as RegionState;
  }
  const lower = raw.trim().toLowerCase();
  if (lower === "uttar pradesh" || lower === "delhi" || lower === "ncr") {
    return "Delhi NCR";
  }
  return "Delhi NCR";
}

function mapInstitutionType(raw: string): InstitutionType {
  return raw === "Private College" ? "Private College" : "Private University";
}

function mapDataConfidence(raw: string): DataConfidence {
  if (VALID_CONFIDENCE.has(raw as DataConfidence)) {
    return raw as DataConfidence;
  }
  return "Sample Placeholder";
}

function extractProgramRow(
  program: ProgramRow | ProgramRow[] | null | undefined
): ProgramRow | null {
  if (!program) return null;
  if (Array.isArray(program)) return program[0] ?? null;
  return program;
}

function toNullableNumber(val: number | string | null | undefined): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function mapUniversityRowToCollege(row: UniversityJoinedRow): College {
  const courses: CourseOffering[] = (row.university_programs ?? []).map(
    (offering) => {
      const program = extractProgramRow(offering.programs);
      return {
        courseName: mapCourseName(program?.code ?? "B.Tech"),
        durationYears: Number(program?.duration_years ?? 3),
        annualTuition: toNullableNumber(offering.tuition_annual),
        annualHostel: toNullableNumber(offering.hostel_annual),
        annualMess: toNullableNumber(offering.mess_annual),
        annualTransport: toNullableNumber(offering.transport_annual),
        oneTimeCharges: toNullableNumber(offering.one_time_charges),
        eligibility: offering.eligibility || "",
        medianPackageLPA: toNullableNumber(offering.median_ctc),
        averagePackageLPA: toNullableNumber(offering.average_ctc),
        highestPackageLPA: toNullableNumber(offering.highest_ctc),
        placementRatePercent: toNullableNumber(offering.placement_rate),
        placementDenominatorNote: offering.denominator_note || "",
        placementReportingYear: offering.reporting_year || "",
      };
    }
  );

  const scholarships: Scholarship[] = (row.scholarships ?? []).map(
    (sch: ScholarshipRow) => ({
      name: sch.name,
      maxWaiverPercent: Number(sch.max_waiver_pct ?? 0),
      condition: sch.conditions || "",
      officialUrl: sch.source_url || row.official_url || "",
    })
  );

  const lastVerifiedDate = row.last_verified_at
    ? row.last_verified_at.slice(0, 10)
    : "Pending";

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    city: row.city,
    state: mapRegionState(row.state),
    institutionType: mapInstitutionType(row.institution_type),
    courses,
    scholarships,
    sourceUrl: row.official_url || "",
    sourceType: row.source_type || "Official Disclosure",
    lastVerifiedDate,
    dataConfidence: mapDataConfidence(row.data_confidence),
    realityCheckSummary:
      row.reality_check_summary ||
      "Verify latest fee circulars and placement denominators on the official source.",
  };
}

const UNIVERSITY_SELECT_QUERY = `
  id,
  slug,
  name,
  city,
  state,
  institution_type,
  official_url,
  source_type,
  reality_check_summary,
  data_confidence,
  last_verified_at,
  created_at,
  university_programs (
    id,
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
    verified_at,
    programs (
      id,
      code,
      name,
      level,
      duration_years
    )
  ),
  scholarships (
    id,
    university_id,
    name,
    max_waiver_pct,
    conditions,
    source_url
  )
`;

function readOverrides(): StoredCollegeOverrides {
  if (typeof window === "undefined") {
    return { version: 1, upserts: [], deletedSlugs: [] };
  }

  try {
    const raw = window.localStorage.getItem(COLLEGES_STORAGE_KEY);
    if (!raw) {
      return { version: 1, upserts: [], deletedSlugs: [] };
    }

    const parsed = JSON.parse(raw);

    // Support direct College[] array format if imported/stored directly
    if (Array.isArray(parsed)) {
      return {
        version: 1,
        upserts: parsed as College[],
        deletedSlugs: SAMPLE_COLLEGES.map((c) => c.slug).filter(
          (slug) => !(parsed as College[]).some((p) => p.slug === slug)
        ),
      };
    }

    if (parsed && typeof parsed === "object") {
      return {
        version: 1,
        upserts: Array.isArray(parsed.upserts) ? (parsed.upserts as College[]) : [],
        deletedSlugs: Array.isArray(parsed.deletedSlugs)
          ? (parsed.deletedSlugs as string[])
          : [],
      };
    }
  } catch {
    // Fall back to default sample data on malformed JSON
  }

  return { version: 1, upserts: [], deletedSlugs: [] };
}

function writeOverrides(overrides: StoredCollegeOverrides): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(COLLEGES_STORAGE_KEY, JSON.stringify(overrides));
  window.dispatchEvent(new CustomEvent(COLLEGES_UPDATED_EVENT));
}

export function getAllColleges(): College[] {
  if (typeof window === "undefined") {
    return SAMPLE_COLLEGES;
  }

  const { upserts, deletedSlugs } = readOverrides();
  const deletedSet = new Set(deletedSlugs);

  const merged: College[] = SAMPLE_COLLEGES.filter(
    (college) => !deletedSet.has(college.slug)
  ).map((college) => ({ ...college }));

  for (const override of upserts) {
    if (deletedSet.has(override.slug)) continue;
    const existingIdx = merged.findIndex(
      (item) => item.id === override.id || item.slug === override.slug
    );
    if (existingIdx >= 0) {
      merged[existingIdx] = override;
    } else {
      merged.push(override);
    }
  }

  return merged;
}

export function getCollegeBySlug(slug: string): College | null {
  const colleges = getAllColleges();
  return colleges.find((college) => college.slug === slug) ?? null;
}

export async function fetchCatalogWithStatus(): Promise<{
  colleges: College[];
  isSampleFallback: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { colleges: getAllColleges(), isSampleFallback: true };
  }

  const client = createBrowserSupabaseClient();
  if (!client) {
    return { colleges: getAllColleges(), isSampleFallback: true };
  }

  try {
    const { data, error } = await client
      .from("universities")
      .select(UNIVERSITY_SELECT_QUERY)
      .order("last_verified_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return { colleges: getAllColleges(), isSampleFallback: true };
    }

    const mapped = (data as unknown as UniversityJoinedRow[])
      .map(mapUniversityRowToCollege)
      .filter((college) => college.courses.length > 0);

    if (mapped.length === 0) {
      return { colleges: getAllColleges(), isSampleFallback: true };
    }

    return { colleges: mapped, isSampleFallback: false };
  } catch {
    return { colleges: getAllColleges(), isSampleFallback: true };
  }
}

export async function fetchAllColleges(): Promise<College[]> {
  const { colleges } = await fetchCatalogWithStatus();
  return colleges;
}

export async function fetchCollegeBySlug(
  slug: string
): Promise<College | null> {
  if (!isSupabaseConfigured()) {
    return getCollegeBySlug(slug);
  }

  const client = createBrowserSupabaseClient();
  if (!client) {
    return getCollegeBySlug(slug);
  }

  try {
    const { data, error } = await client
      .from("universities")
      .select(UNIVERSITY_SELECT_QUERY)
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      return getCollegeBySlug(slug);
    }

    if (!data) {
      return null;
    }

    const mapped = mapUniversityRowToCollege(
      data as unknown as UniversityJoinedRow
    );
    return mapped.courses.length > 0 ? mapped : getCollegeBySlug(slug);
  } catch {
    return getCollegeBySlug(slug);
  }
}

export function upsertCollege(college: College): College[] {
  const overrides = readOverrides();
  const nextDeleted = overrides.deletedSlugs.filter((s) => s !== college.slug);
  const existingIdx = overrides.upserts.findIndex(
    (item) => item.id === college.id || item.slug === college.slug
  );

  const nextUpserts = [...overrides.upserts];
  if (existingIdx >= 0) {
    nextUpserts[existingIdx] = college;
  } else {
    nextUpserts.push(college);
  }

  writeOverrides({
    version: 1,
    upserts: nextUpserts,
    deletedSlugs: nextDeleted,
  });

  return getAllColleges();
}

export function deleteCollege(slug: string): College[] {
  const overrides = readOverrides();
  const nextUpserts = overrides.upserts.filter((item) => item.slug !== slug);
  const isDefaultCollege = SAMPLE_COLLEGES.some((item) => item.slug === slug);

  const nextDeleted = isDefaultCollege
    ? Array.from(new Set([...overrides.deletedSlugs, slug]))
    : overrides.deletedSlugs;

  writeOverrides({
    version: 1,
    upserts: nextUpserts,
    deletedSlugs: nextDeleted,
  });

  return getAllColleges();
}

export function resetToDefaultSampleData(): College[] {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(COLLEGES_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(COLLEGES_UPDATED_EVENT));
  }
  return SAMPLE_COLLEGES;
}

export function exportCollegesAsJSON(): string {
  return JSON.stringify(getAllColleges(), null, 2);
}

export function slugifyCollegeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\[sample\]/g, "sample")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
