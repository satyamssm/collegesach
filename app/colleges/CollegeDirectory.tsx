"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  College,
  CourseName,
  CourseOffering,
  RegionState,
  formatFeeOrPending,
  formatVerifiedDate,
  getAmortizedOneTime,
  getTotalAnnualCost,
} from "@/data/colleges";
import { useColleges } from "@/lib/useCollegeStore";

export type CourseFilter = "All" | CourseName;
export type RegionFilter = "All" | RegionState;
export type MaxCostFilter = "any" | "150000" | "250000" | "350000";
export type SortOption = "cost-asc" | "median-desc" | "verified-desc";

interface CollegeDirectoryProps {
  colleges: College[];
  initialQuery: string;
  initialCourse: CourseFilter;
  initialRegion: RegionFilter;
  initialMaxCost: MaxCostFilter;
  initialSort: SortOption;
}

const COURSE_OPTIONS: CourseFilter[] = ["All", "MCA", "BCA", "B.Tech", "MBA"];
const REGION_OPTIONS: RegionFilter[] = [
  "All",
  "Punjab",
  "Haryana",
  "Delhi NCR",
  "Chandigarh",
];

const MAX_COST_OPTIONS: { value: MaxCostFilter; label: string }[] = [
  { value: "any", label: "Any Annual Cost" },
  { value: "150000", label: "Under ₹1.5L / yr" },
  { value: "250000", label: "Under ₹2.5L / yr" },
  { value: "350000", label: "Under ₹3.5L / yr" },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "cost-asc", label: "Lowest Total Cost" },
  { value: "median-desc", label: "Highest Median Package" },
  { value: "verified-desc", label: "Recently Verified" },
];

function resolveDisplayedCourse(
  college: College,
  courseFilter: CourseFilter,
  query: string,
  maxCostLimit: number | null,
  selectedOverride?: CourseName
): CourseOffering | null {
  if (courseFilter !== "All") {
    const match = college.courses.find((c) => c.courseName === courseFilter);
    if (!match) return null;
    if (maxCostLimit !== null) {
      const cost = getTotalAnnualCost(match);
      if (cost === null || cost > maxCostLimit) {
        return null;
      }
    }
    return match;
  }

  const eligibleCourses =
    maxCostLimit !== null
      ? college.courses.filter((c) => {
          const cost = getTotalAnnualCost(c);
          return cost !== null && cost <= maxCostLimit;
        })
      : college.courses;

  if (eligibleCourses.length === 0) return null;

  if (selectedOverride) {
    const overrideMatch = eligibleCourses.find((c) => c.courseName === selectedOverride);
    if (overrideMatch) return overrideMatch;
  }

  const trimmedQuery = query.trim().toLowerCase();
  if (trimmedQuery) {
    const queryCourseMatch = eligibleCourses.find((c) =>
      c.courseName.toLowerCase().includes(trimmedQuery)
    );
    if (queryCourseMatch) return queryCourseMatch;
  }

  return eligibleCourses[0];
}

export default function CollegeDirectory({
  colleges,
  initialQuery,
  initialCourse,
  initialRegion,
  initialMaxCost,
  initialSort,
}: CollegeDirectoryProps) {
  const liveColleges = useColleges(colleges);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [courseFilter, setCourseFilter] = useState<CourseFilter>(initialCourse);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>(initialRegion);
  const [maxCostFilter, setMaxCostFilter] = useState<MaxCostFilter>(initialMaxCost);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [cardCourseOverrides, setCardCourseOverrides] = useState<
    Record<string, CourseName>
  >({});

  // Sync local filter state when route props change (e.g. navbar navigation)
  useEffect(() => {
    setSearchQuery(initialQuery);
    setCourseFilter(initialCourse);
    setRegionFilter(initialRegion);
    setMaxCostFilter(initialMaxCost);
    setSortBy(initialSort);
    setCardCourseOverrides({});
  }, [initialQuery, initialCourse, initialRegion, initialMaxCost, initialSort]);

  // Keep URL query parameters synchronized with live filter changes
  useEffect(() => {
    const params = new URLSearchParams();
    const trimmed = searchQuery.trim();
    if (trimmed) params.set("q", trimmed);
    if (courseFilter !== "All") params.set("course", courseFilter);
    if (regionFilter !== "All") params.set("region", regionFilter);
    if (maxCostFilter !== "any") params.set("maxCost", maxCostFilter);
    if (sortBy !== "cost-asc") params.set("sort", sortBy);

    const qs = params.toString();
    const nextUrl = qs ? `/colleges?${qs}` : "/colleges";
    window.history.replaceState(null, "", nextUrl);
  }, [searchQuery, courseFilter, regionFilter, maxCostFilter, sortBy]);

  const maxCostLimit = maxCostFilter === "any" ? null : Number(maxCostFilter);

  const filteredItems = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();

    const matched = liveColleges
      .map((college) => {
        if (regionFilter !== "All" && college.state !== regionFilter) {
          return null;
        }

        if (trimmed) {
          const matchesText =
            college.name.toLowerCase().includes(trimmed) ||
            college.city.toLowerCase().includes(trimmed) ||
            college.state.toLowerCase().includes(trimmed) ||
            college.courses.some((c) => c.courseName.toLowerCase().includes(trimmed));

          if (!matchesText) return null;
        }

        const activeCourse = resolveDisplayedCourse(
          college,
          courseFilter,
          searchQuery,
          maxCostLimit,
          cardCourseOverrides[college.id]
        );

        if (!activeCourse) return null;

        return {
          college,
          activeCourse,
          totalAnnualCost: getTotalAnnualCost(activeCourse),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    matched.sort((a, b) => {
      const aCost = a.totalAnnualCost ?? Number.MAX_SAFE_INTEGER;
      const bCost = b.totalAnnualCost ?? Number.MAX_SAFE_INTEGER;
      if (sortBy === "cost-asc") {
        return aCost - bCost;
      }
      if (sortBy === "median-desc") {
        const aMedian = a.activeCourse.medianPackageLPA ?? -1;
        const bMedian = b.activeCourse.medianPackageLPA ?? -1;
        if (bMedian !== aMedian) return bMedian - aMedian;
        return aCost - bCost;
      }
      // verified-desc
      return b.college.lastVerifiedDate.localeCompare(a.college.lastVerifiedDate);
    });

    return matched;
  }, [
    liveColleges,
    searchQuery,
    courseFilter,
    regionFilter,
    maxCostLimit,
    sortBy,
    cardCourseOverrides,
  ]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    courseFilter !== "All" ||
    regionFilter !== "All" ||
    maxCostFilter !== "any" ||
    sortBy !== "cost-asc";

  function handleClearFilters() {
    setSearchQuery("");
    setCourseFilter("All");
    setRegionFilter("All");
    setMaxCostFilter("any");
    setSortBy("cost-asc");
    setCardCourseOverrides({});
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            College Directory · Sample Preview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Discover &amp; Filter Colleges
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Compare real annual out-of-pocket costs, median vs. highest outcomes, and source
            verification dates.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
            {filteredItems.length} {filteredItems.length === 1 ? "college" : "colleges"} shown
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <section
        aria-label="College directory filters"
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12">
          {/* Search input */}
          <div className="lg:col-span-4">
            <label
              htmlFor="directory-search"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Search College, City, or Course
            </label>
            <div className="relative mt-1.5">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                id="directory-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. Mohali, MCA, Aravali..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Course Filter */}
          <div className="lg:col-span-2">
            <label
              htmlFor="course-filter"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Course
            </label>
            <select
              id="course-filter"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value as CourseFilter)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {COURSE_OPTIONS.map((course) => (
                <option key={course} value={course}>
                  {course === "All" ? "All Courses" : course}
                </option>
              ))}
            </select>
          </div>

          {/* Region Filter */}
          <div className="lg:col-span-2">
            <label
              htmlFor="region-filter"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Region
            </label>
            <select
              id="region-filter"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value as RegionFilter)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {REGION_OPTIONS.map((region) => (
                <option key={region} value={region}>
                  {region === "All" ? "All Regions" : region}
                </option>
              ))}
            </select>
          </div>

          {/* Max Annual Cost */}
          <div className="lg:col-span-2">
            <label
              htmlFor="max-cost-filter"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Max Annual Cost
            </label>
            <select
              id="max-cost-filter"
              value={maxCostFilter}
              onChange={(e) => setMaxCostFilter(e.target.value as MaxCostFilter)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {MAX_COST_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div className="lg:col-span-2">
            <label
              htmlFor="sort-filter"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Sort By
            </label>
            <select
              id="sort-filter"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick course pills row */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs font-medium text-slate-500">Quick Course:</span>
          {COURSE_OPTIONS.map((course) => {
            const active = courseFilter === course;
            return (
              <button
                key={course}
                type="button"
                onClick={() => setCourseFilter(course)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-teal-700 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                }`}
              >
                {course === "All" ? "All" : course}
              </button>
            );
          })}
        </div>
      </section>

      {/* Results Grid / Empty State */}
      {filteredItems.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            No sample colleges match your current filters
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Try raising the maximum annual cost limit, switching to another region, or clearing your
            search query.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-5 inline-flex cursor-pointer items-center justify-center rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {filteredItems.map(({ college, activeCourse, totalAnnualCost }) => {
            const amortizedOneTime = getAmortizedOneTime(activeCourse);

            return (
              <article
                key={college.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-shadow hover:shadow-md sm:p-6"
              >
                <div>
                  {/* Card Top Badges & Title */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        {college.dataConfidence === "Sample Placeholder"
                          ? "Sample Data"
                          : college.dataConfidence}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                        {college.institutionType}
                      </span>
                    </div>

                    <span className="text-xs font-medium text-slate-500">
                      {college.city}, {college.state}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold leading-snug text-slate-900 sm:text-xl">
                    {college.name}
                  </h2>

                  {/* Course Selector Pills on Card */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-medium text-slate-500">
                      Showing course:
                    </span>
                    {college.courses.map((course) => {
                      const isSelected = course.courseName === activeCourse.courseName;
                      const isDisabled =
                        courseFilter !== "All" && course.courseName !== courseFilter;
                      const courseCost = getTotalAnnualCost(course);
                      const exceedsCost =
                        maxCostLimit !== null &&
                        (courseCost === null || courseCost > maxCostLimit);

                      return (
                        <button
                          key={course.courseName}
                          type="button"
                          disabled={isDisabled || exceedsCost}
                          onClick={() =>
                            setCardCourseOverrides((prev) => ({
                              ...prev,
                              [college.id]: course.courseName,
                            }))
                          }
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                            isSelected
                              ? "bg-teal-700 text-white"
                              : isDisabled || exceedsCost
                                ? "cursor-not-allowed bg-slate-100 text-slate-400"
                                : "cursor-pointer bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-800"
                          }`}
                        >
                          {course.courseName} ({course.durationYears}y)
                        </button>
                      );
                    })}
                  </div>

                  {/* Cost & Placement Grid */}
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {/* Real Total Annual Cost Box */}
                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                        Real Total Annual Cost ({activeCourse.courseName})
                      </p>
                      <p className="mt-1 text-2xl font-extrabold text-slate-900">
                        {totalAnnualCost !== null ? (
                          <>
                            {formatFeeOrPending(totalAnnualCost)}
                            <span className="text-xs font-medium text-slate-500"> / yr</span>
                          </>
                        ) : (
                          <span className="text-base font-bold text-amber-800">
                            Pending verification
                          </span>
                        )}
                      </p>
                      <dl className="mt-2.5 space-y-1 border-t border-emerald-200/70 pt-2 text-xs text-slate-700">
                        <div className="flex justify-between">
                          <dt className="text-slate-600">Tuition</dt>
                          <dd className="font-medium">
                            {formatFeeOrPending(activeCourse.annualTuition)}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-600">Hostel</dt>
                          <dd className="font-medium">
                            {formatFeeOrPending(activeCourse.annualHostel)}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-600">Mess</dt>
                          <dd className="font-medium">
                            {formatFeeOrPending(activeCourse.annualMess)}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-600">
                            One-time (
                            {activeCourse.oneTimeCharges !== null
                              ? `${formatFeeOrPending(activeCourse.oneTimeCharges)} ÷ ${activeCourse.durationYears}y`
                              : "Pending"}
                            )
                          </dt>
                          <dd className="font-medium">
                            {formatFeeOrPending(amortizedOneTime)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {/* Placement Summary Box */}
                    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                          Placement Summary ({activeCourse.placementReportingYear})
                        </p>

                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                            <p className="text-[11px] font-medium text-slate-500">Median CTC</p>
                            <p className="mt-0.5 text-base font-bold text-slate-900">
                              {activeCourse.medianPackageLPA !== null
                                ? `${activeCourse.medianPackageLPA} LPA`
                                : "Unavailable"}
                            </p>
                          </div>
                          <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                            <p className="text-[11px] font-medium text-slate-500">Highest CTC</p>
                            <p className="mt-0.5 text-base font-bold text-slate-900">
                              {activeCourse.highestPackageLPA !== null
                                ? `${activeCourse.highestPackageLPA} LPA`
                                : "Unavailable"}
                            </p>
                          </div>
                        </div>
                      </div>

                      <p className="mt-2.5 text-[11px] leading-relaxed text-slate-600">
                        {activeCourse.placementRatePercent !== null
                          ? `${activeCourse.placementRatePercent}% placed · `
                          : ""}
                        {activeCourse.placementDenominatorNote}
                      </p>
                    </div>
                  </div>

                  {/* Neutral Reality Check Note */}
                  <p className="mt-3.5 text-xs leading-relaxed text-slate-600">
                    <span className="font-semibold text-slate-800">Reality check: </span>
                    {college.realityCheckSummary}
                  </p>
                </div>

                {/* Card Footer: Verification + Actions */}
                <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3.5 w-3.5 text-teal-700"
                      >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                      {college.sourceType}
                    </span>
                    <span>Last Verified: {formatVerifiedDate(college.lastVerifiedDate)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/compare?ids=${encodeURIComponent(college.slug)}`}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                    >
                      + Compare
                    </Link>
                    <Link
                      href={`/colleges/${encodeURIComponent(college.slug)}?course=${encodeURIComponent(activeCourse.courseName)}`}
                      className="inline-flex items-center justify-center rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
                    >
                      View Reality Check →
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
