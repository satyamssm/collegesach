"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { College, CourseName, formatFeeOrPending, formatINR } from "@/data/colleges";
import { useColleges } from "@/lib/useCollegeStore";

interface FeeCalculatorProps {
  colleges: College[];
  initialCollegeSlug: string;
  initialCourseName: CourseName;
}

type AccommodationMode = "hostel-mess" | "day-scholar";

export default function FeeCalculator({
  colleges,
  initialCollegeSlug,
  initialCourseName,
}: FeeCalculatorProps) {
  const liveColleges = useColleges(colleges);
  const [selectedSlug, setSelectedSlug] = useState(initialCollegeSlug);
  const [selectedCourseName, setSelectedCourseName] =
    useState<CourseName>(initialCourseName);
  const [accommodationMode, setAccommodationMode] =
    useState<AccommodationMode>("hostel-mess");
  const [monthlyPgEstimate, setMonthlyPgEstimate] = useState<number>(0);
  const [includeTransport, setIncludeTransport] = useState<boolean>(false);
  const [waiverPercent, setWaiverPercent] = useState<number>(0);

  useEffect(() => {
    setSelectedSlug(initialCollegeSlug);
    setSelectedCourseName(initialCourseName);
  }, [initialCollegeSlug, initialCourseName]);

  const selectedCollege =
    liveColleges.find((c) => c.slug === selectedSlug) ??
    liveColleges[0] ??
    colleges[0];

  const selectedCourse =
    selectedCollege.courses.find((c) => c.courseName === selectedCourseName) ??
    selectedCollege.courses[0];

  // Keep URL query parameters synchronized with selected college & course
  useEffect(() => {
    if (selectedSlug !== selectedCollege.slug) return;
    const params = new URLSearchParams();
    params.set("college", selectedCollege.slug);
    params.set("course", selectedCourse.courseName);
    window.history.replaceState(null, "", `/calculator?${params.toString()}`);
  }, [selectedSlug, selectedCollege.slug, selectedCourse.courseName]);

  function handleCollegeChange(newSlug: string) {
    const nextCollege =
      liveColleges.find((c) => c.slug === newSlug) ?? liveColleges[0] ?? colleges[0];
    setSelectedSlug(nextCollege.slug);

    const keepsCourse = nextCollege.courses.some(
      (c) => c.courseName === selectedCourseName
    );
    if (!keepsCourse && nextCollege.courses[0]) {
      setSelectedCourseName(nextCollege.courses[0].courseName);
    }
  }

  function handleWaiverChange(rawValue: string) {
    const parsed = Number(rawValue);
    if (Number.isNaN(parsed)) {
      setWaiverPercent(0);
      return;
    }
    setWaiverPercent(Math.min(100, Math.max(0, Math.round(parsed))));
  }

  function handlePgChange(rawValue: string) {
    const parsed = Number(rawValue);
    if (Number.isNaN(parsed) || parsed < 0) {
      setMonthlyPgEstimate(0);
      return;
    }
    setMonthlyPgEstimate(Math.round(parsed));
  }

  function handleReset() {
    setAccommodationMode("hostel-mess");
    setMonthlyPgEstimate(0);
    setIncludeTransport(false);
    setWaiverPercent(0);
  }

  // Real-time itemized math (treat unverified NULL fees as 0 in interactive estimator with warning)
  const hasPendingFees =
    selectedCourse.annualTuition === null ||
    selectedCourse.annualHostel === null ||
    selectedCourse.annualMess === null;
  const grossAnnualTuition = selectedCourse.annualTuition ?? 0;
  const annualScholarshipDiscount = Math.round(
    (grossAnnualTuition * waiverPercent) / 100
  );
  const netAnnualTuition = grossAnnualTuition - annualScholarshipDiscount;

  const annualHostelAndMess =
    accommodationMode === "hostel-mess"
      ? (selectedCourse.annualHostel ?? 0) + (selectedCourse.annualMess ?? 0)
      : monthlyPgEstimate * 12;

  const annualTransportCost = includeTransport
    ? (selectedCourse.annualTransport ?? 0)
    : 0;

  const oneTimeCharges = selectedCourse.oneTimeCharges ?? 0;

  const year1Total =
    netAnnualTuition +
    annualHostelAndMess +
    annualTransportCost +
    oneTimeCharges;

  const fullDegreeTotal =
    (netAnnualTuition + annualHostelAndMess + annualTransportCost) *
      selectedCourse.durationYears +
    oneTimeCharges;

  const fullDegreeScholarshipSavings =
    annualScholarshipDiscount * selectedCourse.durationYears;

  const topScholarship = selectedCollege.scholarships.reduce(
    (best, curr) =>
      curr.maxWaiverPercent > (best?.maxWaiverPercent ?? -1) ? curr : best,
    selectedCollege.scholarships[0]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Out-of-Pocket Estimator · Sample Preview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Total Degree Fee Calculator
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Model your real Year-1 and full-degree expenses with hostel, transport, custom PG
            costs, and optional tuition scholarship estimates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
          >
            Reset Inputs
          </button>
          <Link
            href={`/colleges/${encodeURIComponent(selectedCollege.slug)}?course=${encodeURIComponent(selectedCourse.courseName)}`}
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
          >
            View Reality Check →
          </Link>
        </div>
      </div>

      <div className="mt-7 grid gap-7 lg:grid-cols-12 lg:items-start">
        {/* Left 7 Columns: Calculator Controls */}
        <section
          aria-label="Fee calculator inputs"
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-7"
        >
          {/* College & Course Dropdowns */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="calc-college"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Select College
              </label>
              <select
                id="calc-college"
                value={selectedCollege.slug}
                onChange={(e) => handleCollegeChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {liveColleges.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-course"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Select Course
              </label>
              <select
                id="calc-course"
                value={selectedCourse.courseName}
                onChange={(e) =>
                  setSelectedCourseName(e.target.value as CourseName)
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {selectedCollege.courses.map((c) => (
                  <option key={c.courseName} value={c.courseName}>
                    {c.courseName} ({c.durationYears} Years)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Accommodation Toggle */}
          <div className="border-t border-slate-100 pt-5">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Accommodation &amp; Meals
            </span>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setAccommodationMode("hostel-mess")}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                  accommodationMode === "hostel-mess"
                    ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <p className="text-sm font-bold text-slate-900">
                  Hostel + Mess (Included)
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Adds {formatFeeOrPending(selectedCourse.annualHostel)} hostel +{" "}
                  {formatFeeOrPending(selectedCourse.annualMess)} mess / yr
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAccommodationMode("day-scholar")}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                  accommodationMode === "day-scholar"
                    ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <p className="text-sm font-bold text-slate-900">
                  Day Scholar / Own PG (Excluded)
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Excludes campus hostel &amp; mess; optional custom PG estimate
                </p>
              </button>
            </div>

            {accommodationMode === "day-scholar" && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <label
                  htmlFor="calc-pg-monthly"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Optional Custom Monthly PG / Food Estimate (₹ / month)
                </label>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    id="calc-pg-monthly"
                    type="number"
                    min={0}
                    step={500}
                    value={monthlyPgEstimate}
                    onChange={(e) => handlePgChange(e.target.value)}
                    className="w-44 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  <span className="text-xs text-slate-600">
                    Annualized: {formatINR(monthlyPgEstimate * 12)} / yr (default ₹0)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Campus Transport Toggle */}
          <div className="border-t border-slate-100 pt-5">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Campus Transport
            </span>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setIncludeTransport(false)}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                  !includeTransport
                    ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <p className="text-sm font-bold text-slate-900">Not Required</p>
                <p className="mt-1 text-xs text-slate-600">₹0 transport fee added</p>
              </button>

              <button
                type="button"
                onClick={() => setIncludeTransport(true)}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                  includeTransport
                    ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <p className="text-sm font-bold text-slate-900">
                  Include College Transport
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Adds {formatFeeOrPending(selectedCourse.annualTransport)} / yr bus fee
                </p>
              </button>
            </div>
          </div>

          {/* Tuition Scholarship Waiver Slider */}
          <div className="border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="calc-waiver-range"
                className="text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Estimated Tuition Scholarship Waiver (%)
              </label>
              <div className="flex items-center gap-2">
                <input
                  aria-label="Scholarship waiver percentage"
                  type="number"
                  min={0}
                  max={100}
                  value={waiverPercent}
                  onChange={(e) => handleWaiverChange(e.target.value)}
                  className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-right text-sm font-bold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
                <span className="text-sm font-semibold text-slate-600">%</span>
              </div>
            </div>

            <input
              id="calc-waiver-range"
              type="range"
              min={0}
              max={100}
              step={1}
              value={waiverPercent}
              onChange={(e) => handleWaiverChange(e.target.value)}
              className="mt-3 w-full cursor-pointer accent-teal-700"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-500">
              <span>0% (Full tuition)</span>
              <span>50%</span>
              <span>100% (Full tuition waived)</span>
            </div>

            {topScholarship ? (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs leading-relaxed text-amber-900">
                <span className="font-semibold">Reference Note: </span>
                {selectedCollege.name} lists a maximum sample waiver of{" "}
                <strong>up to {topScholarship.maxWaiverPercent}%</strong> (
                {topScholarship.name}: {topScholarship.condition}). Entering a waiver here is
                an estimate only and does <strong>not</strong> guarantee eligibility or renewal.
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">
                No listed institutional waivers in sample record; any slider value is purely
                hypothetical.
              </p>
            )}
          </div>
        </section>

        {/* Right 5 Columns: Real-Time Cost Summary Card */}
        <aside className="space-y-4 lg:col-span-5 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                Sample Preview Estimate
              </span>
              <span className="text-xs font-semibold text-teal-800">
                {selectedCourse.courseName} · {selectedCourse.durationYears} Years
              </span>
            </div>

            <h2 className="mt-3 text-lg font-bold text-slate-900">
              {selectedCollege.name}
            </h2>

            {hasPendingFees && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                Some official fee fields for this institution are still{" "}
                <strong>Pending verification</strong> and default to ₹0 in this estimate.
              </div>
            )}

            {/* Headline Totals */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-900">
                  Year 1 Net Out-of-Pocket
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {formatINR(year1Total)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-white">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  Full-Degree Net Total ({selectedCourse.durationYears}y)
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {formatINR(fullDegreeTotal)}
                </p>
              </div>
            </div>

            {fullDegreeScholarshipSavings > 0 && (
              <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs font-medium text-teal-900">
                Estimated tuition waiver savings across {selectedCourse.durationYears} years:{" "}
                <strong>{formatINR(fullDegreeScholarshipSavings)}</strong>
              </div>
            )}

            {/* Itemized Breakdown Table */}
            <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-3.5 py-2.5">Cost Item</th>
                    <th className="px-3.5 py-2.5 text-right">Annual</th>
                    <th className="px-3.5 py-2.5 text-right">
                      {selectedCourse.durationYears}-Yr Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  <tr>
                    <td className="px-3.5 py-2.5 text-slate-700">Gross Tuition</td>
                    <td className="px-3.5 py-2.5 text-right font-medium text-slate-900">
                      {formatINR(grossAnnualTuition)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right text-slate-600">
                      {formatINR(
                        grossAnnualTuition * selectedCourse.durationYears
                      )}
                    </td>
                  </tr>

                  {waiverPercent > 0 && (
                    <tr className="bg-emerald-50/40">
                      <td className="px-3.5 py-2.5 font-medium text-emerald-800">
                        Tuition Waiver ({waiverPercent}%)
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold text-emerald-800">
                        -{formatINR(annualScholarshipDiscount)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold text-emerald-800">
                        -{formatINR(fullDegreeScholarshipSavings)}
                      </td>
                    </tr>
                  )}

                  <tr>
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                      Net Tuition
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold text-slate-900">
                      {formatINR(netAnnualTuition)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold text-slate-900">
                      {formatINR(
                        netAnnualTuition * selectedCourse.durationYears
                      )}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-3.5 py-2.5 text-slate-700">
                      {accommodationMode === "hostel-mess"
                        ? "Hostel + Mess"
                        : "Custom PG / Food"}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-medium text-slate-900">
                      {formatINR(annualHostelAndMess)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right text-slate-600">
                      {formatINR(
                        annualHostelAndMess * selectedCourse.durationYears
                      )}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-3.5 py-2.5 text-slate-700">
                      Campus Transport
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-medium text-slate-900">
                      {formatINR(annualTransportCost)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right text-slate-600">
                      {formatINR(
                        annualTransportCost * selectedCourse.durationYears
                      )}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-3.5 py-2.5 text-slate-700">
                      One-Time Mandatory (Yr 1)
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-medium text-slate-900">
                      {formatINR(oneTimeCharges)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right text-slate-600">
                      {formatINR(oneTimeCharges)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Disclaimer */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
              <span className="font-semibold text-slate-800">Disclaimer: </span>
              All figures shown are sample preview numbers for layout and estimation testing.
              Actual tuition, hostel/mess revisions, refundable caution deposits, and scholarship
              continuation rules depend strictly on official university fee circulars.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
