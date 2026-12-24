"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  College,
  CourseName,
  CourseOffering,
  formatFeeOrPending,
  formatINR,
  formatVerifiedDate,
  getFirstYearResidentialTotal,
  getFullDegreeResidentialTotal,
} from "@/data/colleges";
import { useColleges } from "@/lib/useCollegeStore";

export type CompareCourseFilter = "All" | CourseName;

interface CompareCollegesProps {
  colleges: College[];
  initialSelectedSlugs: string[];
  initialCourseFilter: CompareCourseFilter;
}

const COURSE_FILTERS: CompareCourseFilter[] = [
  "All",
  "MCA",
  "BCA",
  "B.Tech",
  "MBA",
];

function getCourseForComparison(
  college: College,
  courseFilter: CompareCourseFilter
): CourseOffering | null {
  if (courseFilter === "All") {
    return college.courses[0] ?? null;
  }
  return college.courses.find((c) => c.courseName === courseFilter) ?? null;
}

function getMaxScholarshipWaiver(college: College): {
  maxPercent: number;
  label: string;
} {
  if (college.scholarships.length === 0) {
    return { maxPercent: 0, label: "None listed" };
  }
  let best = college.scholarships[0];
  for (const s of college.scholarships) {
    if (s.maxWaiverPercent > best.maxWaiverPercent) {
      best = s;
    }
  }
  return {
    maxPercent: best.maxWaiverPercent,
    label: `Up to ${best.maxWaiverPercent}% (${best.name})`,
  };
}

export default function CompareColleges({
  colleges,
  initialSelectedSlugs,
  initialCourseFilter,
}: CompareCollegesProps) {
  const liveColleges = useColleges(colleges);
  const [slots, setSlots] = useState<[string, string, string]>([
    initialSelectedSlugs[0] ?? "",
    initialSelectedSlugs[1] ?? "",
    initialSelectedSlugs[2] ?? "",
  ]);
  const [courseFilter, setCourseFilter] =
    useState<CompareCourseFilter>(initialCourseFilter);

  useEffect(() => {
    setSlots([
      initialSelectedSlugs[0] ?? "",
      initialSelectedSlugs[1] ?? "",
      initialSelectedSlugs[2] ?? "",
    ]);
    setCourseFilter(initialCourseFilter);
  }, [initialSelectedSlugs, initialCourseFilter]);

  // Synchronize URL query parameters
  useEffect(() => {
    const activeIds = slots.filter(Boolean);
    const params = new URLSearchParams();
    if (activeIds.length > 0) {
      params.set("ids", activeIds.join(","));
    }
    if (courseFilter !== "All") {
      params.set("course", courseFilter);
    }
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/compare?${qs}` : "/compare");
  }, [slots, courseFilter]);

  const selectedColleges = useMemo(() => {
    return slots
      .map((slug, slotIdx) => {
        const college = liveColleges.find((c) => c.slug === slug);
        if (!college) return null;
        return { slotIdx, college };
      })
      .filter(
        (item): item is { slotIdx: number; college: College } => item !== null
      );
  }, [slots, liveColleges]);

  const comparedColumns = useMemo(() => {
    return selectedColleges.map(({ slotIdx, college }) => {
      const course = getCourseForComparison(college, courseFilter);
      const firstYearTotal = course ? getFirstYearResidentialTotal(course) : null;
      const fullDegreeTotal = course
        ? getFullDegreeResidentialTotal(course)
        : null;
      const scholarshipInfo = getMaxScholarshipWaiver(college);

      return {
        slotIdx,
        college,
        course,
        firstYearTotal,
        fullDegreeTotal,
        scholarshipInfo,
      };
    });
  }, [selectedColleges, courseFilter]);

  // Find lowest first-year and full-degree total neutrally when >= 2 valid courses are compared
  const lowestFullDegreeTotal = useMemo(() => {
    const validTotals = comparedColumns
      .map((col) => col.fullDegreeTotal)
      .filter((val): val is number => val !== null);
    if (validTotals.length < 2) return null;
    const minVal = Math.min(...validTotals);
    const maxVal = Math.max(...validTotals);
    return minVal < maxVal ? minVal : null;
  }, [comparedColumns]);

  const lowestFirstYearTotal = useMemo(() => {
    const validTotals = comparedColumns
      .map((col) => col.firstYearTotal)
      .filter((val): val is number => val !== null);
    if (validTotals.length < 2) return null;
    const minVal = Math.min(...validTotals);
    const maxVal = Math.max(...validTotals);
    return minVal < maxVal ? minVal : null;
  }, [comparedColumns]);

  function handleSlotChange(slotIndex: 0 | 1 | 2, newSlug: string) {
    setSlots((prev) => {
      const next: [string, string, string] = [...prev] as [
        string,
        string,
        string,
      ];
      next[slotIndex] = newSlug;
      return next;
    });
  }

  function handleClearComparison() {
    setSlots(["", "", ""]);
    setCourseFilter("All");
  }

  function applyPreset(presetSlugs: string[], course: CompareCourseFilter) {
    setSlots([
      presetSlugs[0] ?? "",
      presetSlugs[1] ?? "",
      presetSlugs[2] ?? "",
    ]);
    setCourseFilter(course);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Neutral Comparison · Sample Preview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Compare Colleges Side-by-Side
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Compare up to 3 colleges on real out-of-pocket costs, median vs. highest placements,
            and verified sources without editorial bias.
          </p>
        </div>

        {selectedColleges.length > 0 && (
          <button
            type="button"
            onClick={handleClearComparison}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
          >
            Clear Comparison
          </button>
        )}
      </div>

      {/* Selector Controls */}
      <section
        aria-label="Comparison selection controls"
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2].map((slotIdx) => {
            const currentVal = slots[slotIdx];
            const otherSelected = new Set(
              slots.filter((val, idx) => idx !== slotIdx && Boolean(val))
            );

            return (
              <div key={slotIdx}>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`compare-slot-${slotIdx}`}
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    College {slotIdx + 1}
                  </label>
                  {currentVal && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSlotChange(slotIdx as 0 | 1 | 2, "")
                      }
                      className="cursor-pointer text-[11px] font-semibold text-slate-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <select
                  id={`compare-slot-${slotIdx}`}
                  value={currentVal}
                  onChange={(e) =>
                    handleSlotChange(slotIdx as 0 | 1 | 2, e.target.value)
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                >
                  <option value="">-- Select a college --</option>
                  {liveColleges.map((c) => {
                    const alreadyTaken = otherSelected.has(c.slug);
                    return (
                      <option
                        key={c.slug}
                        value={c.slug}
                        disabled={alreadyTaken}
                      >
                        {c.name} ({c.city})
                      </option>
                    );
                  })}
                </select>
              </div>
            );
          })}

          {/* Shared Course Filter */}
          <div>
            <label
              htmlFor="compare-course-filter"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Shared Course Filter
            </label>
            <select
              id="compare-course-filter"
              value={courseFilter}
              onChange={(e) =>
                setCourseFilter(e.target.value as CompareCourseFilter)
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {COURSE_FILTERS.map((course) => (
                <option key={course} value={course}>
                  {course === "All"
                    ? "All (Primary Course)"
                    : `${course} Only`}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Empty State or Single-College Prompt */}
      {selectedColleges.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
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
              <path d="M16 3h5v5" />
              <path d="M8 3H3v5" />
              <path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3" />
              <path d="m15 9 6-6" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Select 2 or 3 colleges to compare side-by-side
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            Pick institutions from the dropdowns above, or try one of these sample combinations to
            inspect how costs and verified outcomes stack up.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  [
                    "sample-north-india-institute-of-technology",
                    "sample-shivalik-college-of-computing",
                    "sample-yamuna-school-of-applied-sciences",
                  ],
                  "MCA"
                )
              }
              className="cursor-pointer rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
            >
              Compare 3 Sample MCA Colleges
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  [
                    "sample-north-india-institute-of-technology",
                    "sample-aravali-global-university",
                    "sample-satluj-valley-university",
                  ],
                  "B.Tech"
                )
              }
              className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
            >
              Compare 3 Sample B.Tech Colleges
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {selectedColleges.length === 1 && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs font-medium text-teal-900 sm:text-sm">
              1 college selected. Pick 1 or 2 more colleges in the dropdowns above for a full
              side-by-side comparison.
            </div>
          )}

          {/* Responsive Comparison Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 align-top">
                  <th className="w-52 px-4 py-4 text-xs font-bold uppercase tracking-wider text-slate-600 sm:px-5">
                    Comparison Metric
                  </th>
                  {comparedColumns.map(({ slotIdx, college }) => (
                    <th
                      key={`${slotIdx}-${college.slug}`}
                      className="min-w-[220px] border-l border-slate-200 px-4 py-4 align-top sm:px-5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          {college.dataConfidence === "Sample Placeholder"
                            ? "Sample Data"
                            : college.dataConfidence}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleSlotChange(slotIdx as 0 | 1 | 2, "")
                          }
                          className="cursor-pointer text-[11px] font-semibold text-slate-500 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>
                      <Link
                        href={`/colleges/${encodeURIComponent(college.slug)}`}
                        className="mt-2 block text-base font-bold leading-snug text-slate-900 hover:text-teal-700"
                      >
                        {college.name}
                      </Link>
                      <p className="mt-1 text-xs font-normal text-slate-600">
                        {college.city}, {college.state} · {college.institutionType}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {/* Selected Course & Duration */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-3.5 text-xs font-semibold text-slate-700 sm:px-5">
                    Selected Course &amp; Duration
                  </th>
                  {comparedColumns.map(({ college, course }) => (
                    <td
                      key={college.slug}
                      className="border-l border-slate-200 px-4 py-3.5 sm:px-5"
                    >
                      {course ? (
                        <div>
                          <span className="font-bold text-slate-900">
                            {course.courseName}
                          </span>
                          <span className="ml-1.5 text-xs text-slate-600">
                            ({course.durationYears} Years)
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-amber-800">
                          Does not offer {courseFilter}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Annual Tuition */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-3.5 text-xs font-semibold text-slate-700 sm:px-5">
                    Annual Tuition
                  </th>
                  {comparedColumns.map(({ college, course }) => (
                    <td
                      key={college.slug}
                      className="border-l border-slate-200 px-4 py-3.5 font-semibold text-slate-900 sm:px-5"
                    >
                      {course ? formatFeeOrPending(course.annualTuition) : "—"}
                    </td>
                  ))}
                </tr>

                {/* Annual Hostel + Mess */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-3.5 text-xs font-semibold text-slate-700 sm:px-5">
                    Annual Hostel + Mess
                  </th>
                  {comparedColumns.map(({ college, course }) => (
                    <td
                      key={college.slug}
                      className="border-l border-slate-200 px-4 py-3.5 sm:px-5"
                    >
                      {course ? (
                        course.annualHostel !== null || course.annualMess !== null ? (
                          <div>
                            <span className="font-semibold text-slate-900">
                              {formatINR(
                                (course.annualHostel ?? 0) +
                                  (course.annualMess ?? 0)
                              )}
                            </span>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Hostel {formatFeeOrPending(course.annualHostel)} + Mess{" "}
                              {formatFeeOrPending(course.annualMess)}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-amber-800">
                            Pending verification
                          </span>
                        )
                      ) : (
                        "—"
                      )}
                    </td>
                  ))}
                </tr>

                {/* One-Time Mandatory Charges */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-3.5 text-xs font-semibold text-slate-700 sm:px-5">
                    One-Time Mandatory Charges
                  </th>
                  {comparedColumns.map(({ college, course }) => (
                    <td
                      key={college.slug}
                      className="border-l border-slate-200 px-4 py-3.5 font-medium text-slate-800 sm:px-5"
                    >
                      {course ? formatFeeOrPending(course.oneTimeCharges) : "—"}
                    </td>
                  ))}
                </tr>

                {/* First-Year Total Out-of-Pocket Cost */}
                <tr className="bg-emerald-50/30">
                  <th className="bg-emerald-50/60 px-4 py-4 text-xs font-bold text-slate-800 sm:px-5">
                    First-Year Total Out-of-Pocket
                  </th>
                  {comparedColumns.map(({ college, firstYearTotal }) => {
                    const isLowest =
                      firstYearTotal !== null &&
                      lowestFirstYearTotal !== null &&
                      firstYearTotal === lowestFirstYearTotal;
                    return (
                      <td
                        key={college.slug}
                        className="border-l border-slate-200 px-4 py-4 sm:px-5"
                      >
                        {firstYearTotal !== null ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-extrabold text-slate-900">
                              {formatINR(firstYearTotal)}
                            </span>
                            {isLowest && (
                              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                                Lowest Year-1 Cost
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs font-semibold text-amber-800">
                            Pending verification
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Full-Degree Total Cost */}
                <tr className="bg-emerald-50/30">
                  <th className="bg-emerald-50/60 px-4 py-4 text-xs font-bold text-slate-800 sm:px-5">
                    Full-Degree Total Cost
                  </th>
                  {comparedColumns.map(
                    ({ college, course, fullDegreeTotal }) => {
                      const isLowest =
                        fullDegreeTotal !== null &&
                        lowestFullDegreeTotal !== null &&
                        fullDegreeTotal === lowestFullDegreeTotal;
                      return (
                        <td
                          key={college.slug}
                          className="border-l border-slate-200 px-4 py-4 sm:px-5"
                        >
                          {fullDegreeTotal !== null && course ? (
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base font-extrabold text-slate-900">
                                  {formatINR(fullDegreeTotal)}
                                </span>
                                {isLowest && (
                                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                                    Lowest Total Cost
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                Across {course.durationYears} years (residential)
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-amber-800">
                              Pending verification
                            </span>
                          )}
                        </td>
                      );
                    }
                  )}
                </tr>

                {/* Median CTC */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-3.5 text-xs font-semibold text-slate-700 sm:px-5">
                    Median CTC
                  </th>
                  {comparedColumns.map(({ college, course }) => (
                    <td
                      key={college.slug}
                      className="border-l border-slate-200 px-4 py-3.5 sm:px-5"
                    >
                      {course ? (
                        course.medianPackageLPA !== null ? (
                          <span className="font-bold text-slate-900">
                            {course.medianPackageLPA} LPA
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-amber-800">
                            Unavailable
                          </span>
                        )
                      ) : (
                        "—"
                      )}
                    </td>
                  ))}
                </tr>

                {/* Average CTC */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-3.5 text-xs font-semibold text-slate-700 sm:px-5">
                    Average CTC
                  </th>
                  {comparedColumns.map(({ college, course }) => (
                    <td
                      key={college.slug}
                      className="border-l border-slate-200 px-4 py-3.5 sm:px-5"
                    >
                      {course ? (
                        course.averagePackageLPA !== null ? (
                          <span className="font-semibold text-slate-900">
                            {course.averagePackageLPA} LPA
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-amber-800">
                            Unavailable
                          </span>
                        )
                      ) : (
                        "—"
                      )}
                    </td>
                  ))}
                </tr>

                {/* Highest CTC */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-3.5 text-xs font-semibold text-slate-700 sm:px-5">
                    Highest CTC
                  </th>
                  {comparedColumns.map(({ college, course }) => (
                    <td
                      key={college.slug}
                      className="border-l border-slate-200 px-4 py-3.5 sm:px-5"
                    >
                      {course ? (
                        course.highestPackageLPA !== null ? (
                          <span className="font-semibold text-slate-900">
                            {course.highestPackageLPA} LPA
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-amber-800">
                            Unavailable
                          </span>
                        )
                      ) : (
                        "—"
                      )}
                    </td>
                  ))}
                </tr>

                {/* Placement Rate & Reporting Year */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-3.5 text-xs font-semibold text-slate-700 sm:px-5">
                    Placement Rate &amp; Reporting Year
                  </th>
                  {comparedColumns.map(({ college, course }) => (
                    <td
                      key={college.slug}
                      className="border-l border-slate-200 px-4 py-3.5 sm:px-5"
                    >
                      {course ? (
                        <div>
                          <p className="font-semibold text-slate-900">
                            {course.placementRatePercent !== null
                              ? `${course.placementRatePercent}% placed`
                              : "Unavailable"}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {course.placementReportingYear}
                          </p>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                  ))}
                </tr>

                {/* Max Scholarship Waiver & Eligibility */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-3.5 text-xs font-semibold text-slate-700 sm:px-5">
                    Max Scholarship Waiver &amp; Eligibility
                  </th>
                  {comparedColumns.map(
                    ({ college, course, scholarshipInfo }) => (
                      <td
                        key={college.slug}
                        className="border-l border-slate-200 px-4 py-3.5 align-top sm:px-5"
                      >
                        <p className="text-xs font-bold text-teal-800">
                          {scholarshipInfo.label}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {course ? course.eligibility : "—"}
                        </p>
                      </td>
                    )
                  )}
                </tr>

                {/* Last Verified Date & Official Source */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-3.5 text-xs font-semibold text-slate-700 sm:px-5">
                    Last Verified &amp; Official Source
                  </th>
                  {comparedColumns.map(({ college }) => (
                    <td
                      key={college.slug}
                      className="border-l border-slate-200 px-4 py-3.5 sm:px-5"
                    >
                      <p className="text-xs font-semibold text-slate-800">
                        {formatVerifiedDate(college.lastVerifiedDate)}
                      </p>
                      <a
                        href={college.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 underline hover:text-teal-800"
                      >
                        {college.sourceType} ↗
                      </a>
                    </td>
                  ))}
                </tr>

                {/* Quick Action Links */}
                <tr>
                  <th className="bg-slate-50/50 px-4 py-4 text-xs font-semibold text-slate-700 sm:px-5">
                    Next Steps
                  </th>
                  {comparedColumns.map(({ college, course }) => (
                    <td
                      key={college.slug}
                      className="border-l border-slate-200 px-4 py-4 sm:px-5"
                    >
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={
                            course
                              ? `/colleges/${encodeURIComponent(college.slug)}?course=${encodeURIComponent(course.courseName)}`
                              : `/colleges/${encodeURIComponent(college.slug)}`
                          }
                          className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                        >
                          Reality Check →
                        </Link>
                        <Link
                          href={
                            course
                              ? `/calculator?college=${encodeURIComponent(college.slug)}&course=${encodeURIComponent(course.courseName)}`
                              : `/calculator?college=${encodeURIComponent(college.slug)}`
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                        >
                          Fee Calculator
                        </Link>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
