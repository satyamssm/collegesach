import type { Metadata } from "next";
import { normalizeCourseParam } from "@/data/colleges";
import { fetchCollegeBySlug } from "@/lib/collegeStore";
import CollegeRealityCheck from "./CollegeRealityCheck";

type PageParams = Promise<{ slug: string }>;
type PageSearchParams = Promise<{ course?: string | string[] }>;

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const college = await fetchCollegeBySlug(slug);

  if (!college) {
    return {
      title: "College Reality Check | CollegeSach",
    };
  }

  return {
    title: `${college.name} — Reality Check | CollegeSach`,
    description: college.realityCheckSummary,
  };
}

export default async function CollegeProfilePage({
  params,
  searchParams,
}: {
  params: PageParams;
  searchParams: PageSearchParams;
}) {
  const { slug } = await params;
  const initialCollege = await fetchCollegeBySlug(slug);

  const resolvedSearchParams = await searchParams;
  const rawCourse = Array.isArray(resolvedSearchParams.course)
    ? resolvedSearchParams.course[0]
    : resolvedSearchParams.course;
  const requestedCourse = normalizeCourseParam(rawCourse);

  return (
    <CollegeRealityCheck
      slug={slug}
      initialCollege={initialCollege}
      requestedCourse={requestedCourse}
    />
  );
}
