import { DataConfidence } from "@/data/colleges";

export interface UniversityRow {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  institution_type: string;
  official_url: string;
  source_type?: string | null;
  reality_check_summary?: string | null;
  data_confidence: DataConfidence;
  last_verified_at: string | null;
  created_at: string;
}

export interface ProgramRow {
  id: string;
  code: string;
  name: string;
  level: "UG" | "PG" | "Diploma" | "Doctorate";
  duration_years: number;
}

export interface UniversityProgramRow {
  id: string;
  university_id: string;
  program_id: string;
  tuition_annual: number | null;
  hostel_annual: number | null;
  mess_annual: number | null;
  transport_annual: number | null;
  one_time_charges: number | null;
  eligibility: string;
  reporting_year: string;
  median_ctc: number | null;
  average_ctc: number | null;
  highest_ctc: number | null;
  placement_rate: number | null;
  denominator_note: string;
  source_url: string;
  verified_at: string | null;
}

export interface ScholarshipRow {
  id: string;
  university_id: string;
  name: string;
  max_waiver_pct: number | null;
  conditions: string;
  source_url: string;
}

export interface EnquiryRow {
  id: string;
  university_id: string;
  program_id: string | null;
  student_name: string;
  contact: string;
  question: string;
  consented_at: string;
  status: "new" | "reviewed" | "shared" | "deleted";
  created_at: string;
}

export interface SyncQueueRow {
  id: string;
  university_id: string;
  source_url: string;
  fetched_hash: string;
  proposed_payload: Record<string, unknown>;
  diff_summary: string;
  status: "pending" | "approved" | "rejected";
  fetched_at: string;
  reviewed_at: string | null;
}

export interface UniversityJoinedRow extends UniversityRow {
  university_programs?: Array<
    UniversityProgramRow & {
      programs?: ProgramRow | ProgramRow[] | null;
    }
  >;
  scholarships?: ScholarshipRow[];
}
