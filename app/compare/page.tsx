import type { Metadata } from "next";
import { normalizeCourseParam } from "@/data/colleges";
import { fetchAllColleges } from "@/lib/collegeStore";
import CompareColleges, { CompareCourseFilter } from "./CompareColleges";

export const metadata: Metadata = {
  title: "Compare Colleges Side-by-Side | CollegeSach",
  description:
    "Neutral side-by-side comparison of real total costs, median vs. highest placements, scholarships, and verified official sources.",
};

type SearchParams = Promise<{
  ids?: string | string[];
  course?: string | string[];
}>;

function firstParam(val?: string | string[]): string {
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const rawIds = firstParam(params.ids);

  const initialSelectedSlugs = Array.from(
    new Set(
      rawIds
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  ).slice(0, 3);

  const normalizedCourse = normalizeCourseParam(firstParam(params.course));
  const initialCourseFilter: CompareCourseFilter = normalizedCourse ?? "All";
  const colleges = await fetchAllColleges();

  return (
    <CompareColleges
      colleges={colleges}
      initialSelectedSlugs={initialSelectedSlugs}
      initialCourseFilter={initialCourseFilter}
    />
  );
}
