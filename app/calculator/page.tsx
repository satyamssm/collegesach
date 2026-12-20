import type { Metadata } from "next";
import { normalizeCourseParam } from "@/data/colleges";
import { fetchAllColleges } from "@/lib/collegeStore";
import FeeCalculator from "./FeeCalculator";

export const metadata: Metadata = {
  title: "Total Fee Calculator | CollegeSach",
  description:
    "Interactive total degree cost calculator covering net tuition after scholarship waivers, hostel & mess or PG estimates, transport, and one-time charges.",
};

type SearchParams = Promise<{
  college?: string | string[];
  course?: string | string[];
}>;

function firstParam(val?: string | string[]): string {
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

export default async function CalculatorPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const rawCollege = firstParam(params.college).trim();
  const rawCourse = firstParam(params.course).trim();

  const colleges = await fetchAllColleges();
  const matchedCollege =
    colleges.find((c) => c.slug === rawCollege) ?? colleges[0];

  const normalizedCourse = normalizeCourseParam(rawCourse);
  const initialCourseName =
    normalizedCourse ?? matchedCollege.courses[0].courseName;

  return (
    <FeeCalculator
      colleges={colleges}
      initialCollegeSlug={rawCollege || matchedCollege.slug}
      initialCourseName={initialCourseName}
    />
  );
}
