export type RegionState = "Punjab" | "Haryana" | "Delhi NCR" | "Chandigarh";

export type CourseName = "MCA" | "BCA" | "B.Tech" | "MBA";

export type InstitutionType = "Private University" | "Private College";

export type DataConfidence =
  | "Sample Placeholder"
  | "Needs Official Check"
  | "Partially Verified"
  | "Officially Verified"
  | "Verified";

export interface CourseOffering {
  courseName: CourseName;
  durationYears: number;
  annualTuition: number | null;
  annualHostel: number | null;
  annualMess: number | null;
  annualTransport: number | null;
  oneTimeCharges: number | null;
  eligibility: string;
  medianPackageLPA: number | null;
  averagePackageLPA: number | null;
  highestPackageLPA: number | null;
  placementRatePercent: number | null;
  placementDenominatorNote: string;
  placementReportingYear: string;
}

export interface Scholarship {
  name: string;
  maxWaiverPercent: number;
  condition: string;
  officialUrl: string;
}

export interface College {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: RegionState;
  institutionType: InstitutionType;
  courses: CourseOffering[];
  scholarships: Scholarship[];
  sourceUrl: string;
  sourceType: string;
  lastVerifiedDate: string;
  dataConfidence: DataConfidence;
  realityCheckSummary: string;
}

export function getAmortizedOneTime(course: CourseOffering): number | null {
  if (course.oneTimeCharges === null) return null;
  if (course.durationYears <= 0) return course.oneTimeCharges;
  return Math.round(course.oneTimeCharges / course.durationYears);
}

export function getTotalAnnualCost(course: CourseOffering): number | null {
  if (course.annualTuition === null) return null;
  return (
    course.annualTuition +
    (course.annualHostel ?? 0) +
    (course.annualMess ?? 0) +
    (getAmortizedOneTime(course) ?? 0)
  );
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatFeeOrPending(amount: number | null): string {
  if (amount === null) return "Pending verification";
  return formatINR(amount);
}

export function getFirstYearResidentialTotal(course: CourseOffering): number | null {
  if (course.annualTuition === null) return null;
  return (
    course.annualTuition +
    (course.annualHostel ?? 0) +
    (course.annualMess ?? 0) +
    (course.oneTimeCharges ?? 0)
  );
}

export function getFullDegreeResidentialTotal(course: CourseOffering): number | null {
  if (course.annualTuition === null) return null;
  return (
    (course.annualTuition +
      (course.annualHostel ?? 0) +
      (course.annualMess ?? 0)) *
      course.durationYears +
    (course.oneTimeCharges ?? 0)
  );
}

export function normalizeCourseParam(raw?: string | null): CourseName | null {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase();
  if (lower === "mca") return "MCA";
  if (lower === "bca") return "BCA";
  if (lower === "b.tech" || lower === "btech") return "B.Tech";
  if (lower === "mba") return "MBA";
  return null;
}

const VERIFIED_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatVerifiedDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const month = VERIFIED_MONTHS[monthIdx];
  if (!month || Number.isNaN(day)) return isoDate;
  return `${day} ${month} ${year}`;
}

export function formatLakhs(amount: number): string {
  const lakhs = amount / 100000;
  return `₹${lakhs.toFixed(2).replace(/\.00$/, "")}L`;
}

export const SAMPLE_COLLEGES: College[] = [
  {
    id: "sample-niit-mohali",
    slug: "sample-north-india-institute-of-technology",
    name: "[Sample] North India Institute of Technology",
    city: "Mohali",
    state: "Punjab",
    institutionType: "Private University",
    courses: [
      {
        courseName: "B.Tech",
        durationYears: 4,
        annualTuition: 145000,
        annualHostel: 58000,
        annualMess: 42000,
        annualTransport: 24000,
        oneTimeCharges: 28000,
        eligibility: "10+2 with PCM (min. 60% aggregate) + JEE Main / Institutional Test",
        medianPackageLPA: 4.8,
        averagePackageLPA: 5.4,
        highestPackageLPA: 16.5,
        placementRatePercent: 74,
        placementDenominatorNote:
          "Calculated against final-year students who opted in and met 6.5 CGPA eligibility criteria.",
        placementReportingYear: "2025-26 (Sample)",
      },
      {
        courseName: "MCA",
        durationYears: 2,
        annualTuition: 118000,
        annualHostel: 58000,
        annualMess: 42000,
        annualTransport: 24000,
        oneTimeCharges: 20000,
        eligibility: "BCA / B.Sc (CS/IT) or graduation with Mathematics at 10+2/UG level (min. 55%)",
        medianPackageLPA: 4.2,
        averagePackageLPA: 4.7,
        highestPackageLPA: 11.0,
        placementRatePercent: 68,
        placementDenominatorNote:
          "Includes full-time software and QA offers; internship-only conversions excluded.",
        placementReportingYear: "2025-26 (Sample)",
      },
    ],
    scholarships: [
      {
        name: "Merit Entry Waiver (Sample)",
        maxWaiverPercent: 30,
        condition: "90%+ in qualifying board/UG exam; renewal requires 7.5+ CGPA without backlogs.",
        officialUrl: "https://example.edu/sample-niit/scholarships",
      },
    ],
    sourceUrl: "https://example.edu/sample-niit/fees-and-placements-2026.pdf",
    sourceType: "Official Fee PDF (Sample)",
    lastVerifiedDate: "2026-11-18",
    dataConfidence: "Sample Placeholder",
    realityCheckSummary:
      "Predictable hostel and mess structure with moderate B.Tech/MCA median outcomes; renewal conditions on merit scholarships are strict after Year 1.",
  },
  {
    id: "sample-chandigarh-tech-college",
    slug: "sample-shivalik-college-of-computing",
    name: "[Sample] Shivalik College of Computing & Management",
    city: "Chandigarh",
    state: "Chandigarh",
    institutionType: "Private College",
    courses: [
      {
        courseName: "BCA",
        durationYears: 3,
        annualTuition: 68000,
        annualHostel: 40000,
        annualMess: 28000,
        annualTransport: 16000,
        oneTimeCharges: 12000,
        eligibility: "10+2 in any stream with at least 50% marks",
        medianPackageLPA: 3.1,
        averagePackageLPA: 3.4,
        highestPackageLPA: 6.5,
        placementRatePercent: 58,
        placementDenominatorNote:
          "Excludes students opting for MCA/higher studies (~32% of graduating batch).",
        placementReportingYear: "2025-26 (Sample)",
      },
      {
        courseName: "MCA",
        durationYears: 2,
        annualTuition: 84000,
        annualHostel: 40000,
        annualMess: 28000,
        annualTransport: 16000,
        oneTimeCharges: 12000,
        eligibility: "Graduation with 50% marks and Mathematics / Computer Applications background",
        medianPackageLPA: 3.8,
        averagePackageLPA: 4.1,
        highestPackageLPA: 8.2,
        placementRatePercent: 64,
        placementDenominatorNote:
          "Based on eligible registered candidates across IT services and local product firms.",
        placementReportingYear: "2025-26 (Sample)",
      },
    ],
    scholarships: [
      {
        name: "Single-Parent & Need Support Grant (Sample)",
        maxWaiverPercent: 25,
        condition: "Annual family income below ₹4.5L with verified income certificate.",
        officialUrl: "https://example.edu/sample-shivalik/financial-aid",
      },
    ],
    sourceUrl: "https://example.edu/sample-shivalik/prospectus-2026",
    sourceType: "Prospectus & Fee Schedule (Sample)",
    lastVerifiedDate: "2026-12-01",
    dataConfidence: "Sample Placeholder",
    realityCheckSummary:
      "Lower total annual cost option in Chandigarh for BCA and MCA; entry-level IT service placements dominate, so self-driven portfolio building matters.",
  },
  {
    id: "sample-aravali-university",
    slug: "sample-aravali-global-university",
    name: "[Sample] Aravali Global University",
    city: "Gurugram",
    state: "Delhi NCR",
    institutionType: "Private University",
    courses: [
      {
        courseName: "MBA",
        durationYears: 2,
        annualTuition: 265000,
        annualHostel: 82000,
        annualMess: 48000,
        annualTransport: 32000,
        oneTimeCharges: 40000,
        eligibility: "Bachelor's degree (50%+) + CAT / MAT / CMAT / Personal Interview",
        medianPackageLPA: 6.4,
        averagePackageLPA: 7.1,
        highestPackageLPA: 15.0,
        placementRatePercent: 81,
        placementDenominatorNote:
          "Reported across 210 participating graduates; 14 opted for family business or entrepreneurship.",
        placementReportingYear: "2025-26 (Sample)",
      },
      {
        courseName: "B.Tech",
        durationYears: 4,
        annualTuition: 210000,
        annualHostel: 82000,
        annualMess: 48000,
        annualTransport: 32000,
        oneTimeCharges: 40000,
        eligibility: "10+2 PCM with 60%+ aggregate",
        medianPackageLPA: 5.5,
        averagePackageLPA: 6.2,
        highestPackageLPA: 21.0,
        placementRatePercent: 76,
        placementDenominatorNote:
          "Median reflects full-time offers verified via offer letters; variable pay included in CTC.",
        placementReportingYear: "2025-26 (Sample)",
      },
    ],
    scholarships: [
      {
        name: "Entrance Percentile Tuition Waiver (Sample)",
        maxWaiverPercent: 40,
        condition: "85+ percentile in CAT/JEE Main; covers tuition component only.",
        officialUrl: "https://example.edu/sample-aravali/waivers",
      },
    ],
    sourceUrl: "https://example.edu/sample-aravali/nirf-and-fee-disclosure-2026",
    sourceType: "NIRF Filing & Fee Portal (Sample)",
    lastVerifiedDate: "2026-11-28",
    dataConfidence: "Sample Placeholder",
    realityCheckSummary:
      "Strong Delhi NCR corporate access and structured placement reporting, but total annual residential costs cross ₹3.5L without a tuition waiver.",
  },
  {
    id: "sample-kurukshetra-heritage",
    slug: "sample-kurukshetra-heritage-institute",
    name: "[Sample] Kurukshetra Heritage Institute of Studies",
    city: "Kurukshetra",
    state: "Haryana",
    institutionType: "Private College",
    courses: [
      {
        courseName: "BCA",
        durationYears: 3,
        annualTuition: 56000,
        annualHostel: 34000,
        annualMess: 26000,
        annualTransport: 14000,
        oneTimeCharges: 9000,
        eligibility: "10+2 pass with minimum 45% aggregate from a recognized board",
        medianPackageLPA: 2.8,
        averagePackageLPA: 3.1,
        highestPackageLPA: 5.4,
        placementRatePercent: 49,
        placementDenominatorNote:
          "Campus drive covers regional support & junior developer roles; many graduates pursue PG.",
        placementReportingYear: "2024-25 (Sample)",
      },
      {
        courseName: "MBA",
        durationYears: 2,
        annualTuition: 92000,
        annualHostel: 36000,
        annualMess: 26000,
        annualTransport: 14000,
        oneTimeCharges: 11000,
        eligibility: "Graduation in any discipline with 50% aggregate",
        medianPackageLPA: 3.6,
        averagePackageLPA: 4.0,
        highestPackageLPA: 7.5,
        placementRatePercent: 61,
        placementDenominatorNote:
          "Includes banking, BFSI sales, and operations trainee roles across North India.",
        placementReportingYear: "2024-25 (Sample)",
      },
    ],
    scholarships: [
      {
        name: "Haryana Domicile Merit Aid (Sample)",
        maxWaiverPercent: 20,
        condition: "80%+ in 12th/UG for Haryana domicile applicants.",
        officialUrl: "https://example.edu/sample-kurukshetra/scholarship-rules",
      },
    ],
    sourceUrl: "https://example.edu/sample-kurukshetra/fee-notice-2026.pdf",
    sourceType: "Admission Brochure (Sample)",
    lastVerifiedDate: "2026-10-14",
    dataConfidence: "Sample Placeholder",
    realityCheckSummary:
      "Most affordable residential option in the sample set (under ₹1.5L/year for BCA), though placement volume and package ceilings are modest.",
  },
  {
    id: "sample-noida-applied-sciences",
    slug: "sample-yamuna-school-of-applied-sciences",
    name: "[Sample] Yamuna School of Applied Sciences",
    city: "Greater Noida",
    state: "Delhi NCR",
    institutionType: "Private College",
    courses: [
      {
        courseName: "MCA",
        durationYears: 2,
        annualTuition: 132000,
        annualHostel: 64000,
        annualMess: 38000,
        annualTransport: 22000,
        oneTimeCharges: 18000,
        eligibility: "BCA / B.Sc IT / Graduation with Mathematics (50%+)",
        medianPackageLPA: null,
        averagePackageLPA: null,
        highestPackageLPA: null,
        placementRatePercent: null,
        placementDenominatorNote:
          "First revamped MCA cohort graduates in 2027; audited batch placement figures are unavailable.",
        placementReportingYear: "Not Yet Published (Sample)",
      },
      {
        courseName: "BCA",
        durationYears: 3,
        annualTuition: 105000,
        annualHostel: 64000,
        annualMess: 38000,
        annualTransport: 22000,
        oneTimeCharges: 18000,
        eligibility: "10+2 with 50% aggregate (Mathematics/CS preferred)",
        medianPackageLPA: 3.5,
        averagePackageLPA: 3.9,
        highestPackageLPA: 9.0,
        placementRatePercent: 62,
        placementDenominatorNote:
          "Combined campus + pooled NCR placement drives across 2025-26.",
        placementReportingYear: "2025-26 (Sample)",
      },
    ],
    scholarships: [
      {
        name: "Early-Bird Seat Confirmation Rebate (Sample)",
        maxWaiverPercent: 10,
        condition: "First-semester tuition rebate for admissions confirmed before June 30.",
        officialUrl: "https://example.edu/sample-yamuna/admissions-aid",
      },
    ],
    sourceUrl: "https://example.edu/sample-yamuna/mandatory-disclosure-2026",
    sourceType: "Mandatory Disclosure (Sample)",
    lastVerifiedDate: "2026-12-05",
    dataConfidence: "Sample Placeholder",
    realityCheckSummary:
      "Transparently discloses that its new MCA track lacks audited placement numbers yet; verify current lab infrastructure and pooled-drive rules before joining.",
  },
  {
    id: "sample-satluj-polytechnic-univ",
    slug: "sample-satluj-valley-university",
    name: "[Sample] Satluj Valley University",
    city: "Ludhiana",
    state: "Punjab",
    institutionType: "Private University",
    courses: [
      {
        courseName: "B.Tech",
        durationYears: 4,
        annualTuition: 112000,
        annualHostel: 48000,
        annualMess: 36000,
        annualTransport: 18000,
        oneTimeCharges: 22000,
        eligibility: "10+2 with Physics & Mathematics (min. 55% aggregate)",
        medianPackageLPA: 4.1,
        averagePackageLPA: 4.6,
        highestPackageLPA: 13.5,
        placementRatePercent: 70,
        placementDenominatorNote:
          "Covers CSE, IT, and ECE branches combined; core mechanical/civil median is lower.",
        placementReportingYear: "2025-26 (Sample)",
      },
      {
        courseName: "MBA",
        durationYears: 2,
        annualTuition: 124000,
        annualHostel: 48000,
        annualMess: 36000,
        annualTransport: 18000,
        oneTimeCharges: 20000,
        eligibility: "Graduation with 50%+ and valid CMAT / MAT / University Entrance score",
        medianPackageLPA: 4.5,
        averagePackageLPA: 5.0,
        highestPackageLPA: 10.5,
        placementRatePercent: 72,
        placementDenominatorNote:
          "Denominator includes all graduating students opting for campus placement.",
        placementReportingYear: "2025-26 (Sample)",
      },
    ],
    scholarships: [
      {
        name: "Academic Excellence Continuation Grant (Sample)",
        maxWaiverPercent: 35,
        condition: "Top 10% of incoming class based on entrance + board score; 8.0 CGPA renewal.",
        officialUrl: "https://example.edu/sample-satluj/scholarships",
      },
    ],
    sourceUrl: "https://example.edu/sample-satluj/fee-structure-2026.pdf",
    sourceType: "University Fee Ordinance (Sample)",
    lastVerifiedDate: "2026-11-09",
    dataConfidence: "Sample Placeholder",
    realityCheckSummary:
      "Balanced total cost around ₹2L/year for Punjab students; CSE/IT drives lift overall B.Tech medians, so check branch-wise placement splits.",
  },
];
