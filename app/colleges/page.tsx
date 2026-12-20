import type { Metadata } from "next";
import { fetchAllColleges } from "@/lib/collegeStore";
import CollegeDirectory, {
  CourseFilter,
  MaxCostFilter,
  RegionFilter,
  SortOption,
} from "./CollegeDirectory";

export const metadata: Metadata = {
  title: "College Directory | CollegeSach",
  description:
    "Discover and filter colleges by real total annual cost, verified placement outcomes, course, and region.",
};

type SearchParams = Promise<{
  q?: string | string[];
  course?: string | string[];
  region?: string | string[];
  maxCost?: string | string[];
  sort?: string | string[];
}>;

function firstParam(val?: string | string[]): string {
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

function normalizeCourse(raw: string): CourseFilter {
  const lower = raw.trim().toLowerCase();
  if (lower === "mca") return "MCA";
  if (lower === "bca") return "BCA";
  if (lower === "b.tech" || lower === "btech") return "B.Tech";
  if (lower === "mba") return "MBA";
  return "All";
}

function normalizeRegion(raw: string): RegionFilter {
  const lower = raw.trim().toLowerCase();
  if (lower === "punjab") return "Punjab";
  if (lower === "haryana") return "Haryana";
  if (lower === "delhi ncr" || lower === "delhi-ncr") return "Delhi NCR";
  if (lower === "chandigarh") return "Chandigarh";
  return "All";
}

function normalizeMaxCost(raw: string): MaxCostFilter {
  if (raw === "150000" || raw === "250000" || raw === "350000") return raw;
  return "any";
}

function normalizeSort(raw: string): SortOption {
  if (raw === "median-desc" || raw === "verified-desc" || raw === "cost-asc") return raw;
  return "cost-asc";
}

export default async function CollegesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;

  const initialQuery = firstParam(params.q).trim();
  const initialCourse = normalizeCourse(firstParam(params.course));
  const initialRegion = normalizeRegion(firstParam(params.region));
  const initialMaxCost = normalizeMaxCost(firstParam(params.maxCost));
  const initialSort = normalizeSort(firstParam(params.sort));
  const colleges = await fetchAllColleges();

  return (
    <CollegeDirectory
      colleges={colleges}
      initialQuery={initialQuery}
      initialCourse={initialCourse}
      initialRegion={initialRegion}
      initialMaxCost={initialMaxCost}
      initialSort={initialSort}
    />
  );
}
