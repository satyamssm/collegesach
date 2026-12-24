"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  College,
  CourseName,
  formatFeeOrPending,
  formatVerifiedDate,
  getFirstYearResidentialTotal,
  getFullDegreeResidentialTotal,
} from "@/data/colleges";
import {
  CONSENT_NOTICE_TEXT,
  CollegeEnquiry,
  deleteEnquiryFromStorage,
  saveEnquiryToStorage,
} from "@/lib/enquiries";
import { useCollegeBySlug } from "@/lib/useCollegeStore";

interface CollegeRealityCheckLoaderProps {
  slug: string;
  initialCollege: College | null;
  requestedCourse: CourseName | null;
}

interface CollegeRealityCheckProps {
  college: College;
  initialCourseName: CourseName;
}

function formatPackage(value: number | null): string {
  if (value === null) return "Unavailable in verified source";
  return `${value} LPA`;
}

function isValidContact(raw: string): boolean {
  const trimmed = raw.trim();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (emailPattern.test(trimmed)) return true;

  const digitsOnly = trimmed.replace(/[\s\-()+]/g, "");
  return /^\d{10,13}$/.test(digitsOnly);
}

export default function CollegeRealityCheckLoader({
  slug,
  initialCollege,
  requestedCourse,
}: CollegeRealityCheckLoaderProps) {
  const { college, hydrated } = useCollegeBySlug(slug, initialCollege);

  if (!college) {
    if (hydrated) {
      notFound();
    }
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Loading college profile...
        </div>
      </div>
    );
  }

  const matchedCourse = requestedCourse
    ? college.courses.find((c) => c.courseName === requestedCourse)
    : undefined;
  const initialCourseName =
    matchedCourse?.courseName ?? college.courses[0].courseName;

  return (
    <CollegeRealityCheckContent
      college={college}
      initialCourseName={initialCourseName}
    />
  );
}

function CollegeRealityCheckContent({
  college,
  initialCourseName,
}: CollegeRealityCheckProps) {
  const [selectedCourseName, setSelectedCourseName] =
    useState<CourseName>(initialCourseName);

  // Sync course tab when server-provided initialCourseName changes
  useEffect(() => {
    setSelectedCourseName(initialCourseName);
  }, [initialCourseName]);

  const activeCourse =
    college.courses.find((c) => c.courseName === selectedCourseName) ??
    college.courses[0];

  // Enquiry form state
  const [studentName, setStudentName] = useState("");
  const [contact, setContact] = useState("");
  const [targetCourse, setTargetCourse] = useState<CourseName>(activeCourse.courseName);
  const [question, setQuestion] = useState("");
  const [consentChecked, setConsentChecked] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedEnquiry, setSavedEnquiry] = useState<CollegeEnquiry | null>(null);
  const [deletedMessage, setDeletedMessage] = useState<string | null>(null);

  // Keep target course synced when switching tabs before submission
  useEffect(() => {
    if (!savedEnquiry) {
      setTargetCourse(activeCourse.courseName);
    }
  }, [activeCourse.courseName, savedEnquiry]);

  function handleCourseTabClick(courseName: CourseName) {
    setSelectedCourseName(courseName);
    const params = new URLSearchParams(window.location.search);
    params.set("course", courseName);
    window.history.replaceState(
      null,
      "",
      `/colleges/${encodeURIComponent(college.slug)}?${params.toString()}`
    );
  }

  function handleEnquirySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setDeletedMessage(null);

    if (!consentChecked) {
      setFormError("Please confirm explicit consent before submitting.");
      return;
    }

    const trimmedName = studentName.trim();
    const trimmedContact = contact.trim();

    if (trimmedName.length < 2) {
      setFormError("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!isValidContact(trimmedContact)) {
      setFormError(
        "Please enter a valid email address or 10-digit mobile number."
      );
      return;
    }

    const enquiryId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `enq-${Date.now()}`;

    const newEnquiry: CollegeEnquiry = {
      id: enquiryId,
      collegeId: college.id,
      collegeSlug: college.slug,
      collegeName: college.name,
      targetCourse,
      studentName: trimmedName,
      contact: trimmedContact,
      question: question.trim(),
      consentGiven: true,
      consentText: CONSENT_NOTICE_TEXT,
      submittedAt: new Date().toISOString(),
    };

    saveEnquiryToStorage(newEnquiry);
    setSavedEnquiry(newEnquiry);
    setStudentName("");
    setContact("");
    setQuestion("");
    setConsentChecked(false);
  }

  function handleDeleteEnquiry() {
    if (!savedEnquiry) return;
    deleteEnquiryFromStorage(savedEnquiry.id);
    setSavedEnquiry(null);
    setDeletedMessage(
      "Your enquiry was permanently removed from this browser's storage."
    );
  }

  const firstYearTotal = getFirstYearResidentialTotal(activeCourse);
  const fullDegreeTotal = getFullDegreeResidentialTotal(activeCourse);
  const dayScholarFirstYear =
    activeCourse.annualTuition !== null
      ? activeCourse.annualTuition +
        (activeCourse.annualTransport ?? 0) +
        (activeCourse.oneTimeCharges ?? 0)
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Top Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-5">
        <Link
          href="/colleges"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 transition-colors hover:text-teal-800"
        >
          ← Back to Colleges
        </Link>
      </nav>

      {/* College Header Card */}
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-amber-500"
                />
                {college.dataConfidence === "Sample Placeholder"
                  ? "Sample Preview Data"
                  : college.dataConfidence}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {college.institutionType}
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                {college.city}, {college.state}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {college.name}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
              {college.realityCheckSummary}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Link
              href={`/compare?ids=${encodeURIComponent(college.slug)}&course=${encodeURIComponent(activeCourse.courseName)}`}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
            >
              Compare College
            </Link>
            <Link
              href={`/calculator?college=${encodeURIComponent(college.slug)}&course=${encodeURIComponent(activeCourse.courseName)}`}
              className="inline-flex items-center justify-center rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
            >
              Open Fee Calculator
            </Link>
          </div>
        </div>

        {/* Course Selector Tabs */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Select Course:
            </span>
            <div
              role="tablist"
              aria-label="Course selector"
              className="flex flex-wrap gap-2"
            >
              {college.courses.map((course) => {
                const isSelected = course.courseName === activeCourse.courseName;
                return (
                  <button
                    key={course.courseName}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleCourseTabClick(course.courseName)}
                    className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                      isSelected
                        ? "bg-teal-700 text-white shadow-2xs"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                    }`}
                  >
                    {course.courseName} · {course.durationYears} Years
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content: 4-Section Reality Check + Consent-First Enquiry Sidebar */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left 8 Columns: College Reality Check */}
        <div className="space-y-6 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              College Reality Check — {activeCourse.courseName}
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Duration: {activeCourse.durationYears} Years
            </span>
          </div>

          {/* Section A: Real Total Cost Breakdown */}
          <section
            aria-labelledby="section-a-cost"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Section A
                </p>
                <h3 id="section-a-cost" className="text-lg font-bold text-slate-900">
                  Real Total Cost Breakdown
                </h3>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                Residential Estimate
              </span>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Fee Component</th>
                    <th className="px-4 py-3">Frequency</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">Annual Tuition</td>
                    <td className="px-4 py-3 text-slate-500">Per year</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatFeeOrPending(activeCourse.annualTuition)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">Annual Hostel</td>
                    <td className="px-4 py-3 text-slate-500">Per year (residential)</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatFeeOrPending(activeCourse.annualHostel)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">Annual Mess</td>
                    <td className="px-4 py-3 text-slate-500">Per year (residential)</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatFeeOrPending(activeCourse.annualMess)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50/50">
                    <td className="px-4 py-3 font-medium text-slate-700">
                      Annual Transport{" "}
                      <span className="text-xs font-normal text-slate-500">
                        (Day-scholar alternative)
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">Optional / yr</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700">
                      {formatFeeOrPending(activeCourse.annualTransport)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      One-Time Mandatory Charges
                    </td>
                    <td className="px-4 py-3 text-slate-500">Year 1 admission</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatFeeOrPending(activeCourse.oneTimeCharges)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                  First-Year Out-of-Pocket Total
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {formatFeeOrPending(firstYearTotal)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Tuition + Hostel + Mess + One-Time Mandatory Charges
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Estimated Full-Degree Total ({activeCourse.durationYears} Years)
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {formatFeeOrPending(fullDegreeTotal)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Day-scholar Year 1 (with Transport instead of Hostel/Mess):{" "}
                  <span className="font-semibold text-slate-800">
                    {formatFeeOrPending(dayScholarFirstYear)}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
              <span className="font-semibold text-slate-800">
                Assumptions &amp; Exclusions:{" "}
              </span>
              Full-degree totals assume constant annual tuition, hostel, and mess fees across{" "}
              {activeCourse.durationYears} years. Annual transport applies only to day scholars
              opting out of hostel &amp; mess. Excludes personal living expenses, laptop/books,
              examination back-paper fees, and optional single-room AC upgrades.
            </div>
          </section>

          {/* Section B: Honest Placement Transparency */}
          <section
            aria-labelledby="section-b-placements"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Section B
                </p>
                <h3
                  id="section-b-placements"
                  className="text-lg font-bold text-slate-900"
                >
                  Honest Placement Transparency
                </h3>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                Reporting Year: {activeCourse.placementReportingYear}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-medium text-slate-500">Median CTC</p>
                <p
                  className={`mt-1 font-bold ${
                    activeCourse.medianPackageLPA === null
                      ? "text-sm text-amber-800"
                      : "text-xl text-slate-900"
                  }`}
                >
                  {formatPackage(activeCourse.medianPackageLPA)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-medium text-slate-500">Average CTC</p>
                <p
                  className={`mt-1 font-bold ${
                    activeCourse.averagePackageLPA === null
                      ? "text-sm text-amber-800"
                      : "text-xl text-slate-900"
                  }`}
                >
                  {formatPackage(activeCourse.averagePackageLPA)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-medium text-slate-500">Highest CTC</p>
                <p
                  className={`mt-1 font-bold ${
                    activeCourse.highestPackageLPA === null
                      ? "text-sm text-amber-800"
                      : "text-xl text-slate-900"
                  }`}
                >
                  {formatPackage(activeCourse.highestPackageLPA)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-medium text-slate-500">Placement Rate</p>
                <p
                  className={`mt-1 font-bold ${
                    activeCourse.placementRatePercent === null
                      ? "text-sm text-amber-800"
                      : "text-xl text-slate-900"
                  }`}
                >
                  {activeCourse.placementRatePercent !== null
                    ? `${activeCourse.placementRatePercent}%`
                    : "Unavailable in verified source"}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
              <span className="font-semibold text-slate-900">
                Placement Denominator Note:{" "}
              </span>
              {activeCourse.placementDenominatorNote}
            </div>
          </section>

          {/* Section C: Scholarships & Eligibility */}
          <section
            aria-labelledby="section-c-scholarships"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Section C
            </p>
            <h3
              id="section-c-scholarships"
              className="text-lg font-bold text-slate-900"
            >
              Scholarships &amp; Eligibility
            </h3>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Eligibility ({activeCourse.courseName})
              </p>
              <p className="mt-1.5 text-sm text-slate-800">{activeCourse.eligibility}</p>
            </div>

            <div className="mt-4 space-y-3">
              {college.scholarships.map((scholarship) => (
                <div
                  key={scholarship.name}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900">
                        {scholarship.name}
                      </h4>
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
                        Up to {scholarship.maxWaiverPercent}% Waiver
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {scholarship.condition}
                    </p>
                  </div>

                  <a
                    href={scholarship.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-700 transition-colors hover:border-teal-300 hover:bg-teal-50"
                  >
                    Official Scholarship Link ↗
                  </a>
                </div>
              ))}
            </div>
          </section>

          {/* Section D: Source Transparency & Reality Check Summary */}
          <section
            aria-labelledby="section-d-sources"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Section D
                </p>
                <h3 id="section-d-sources" className="text-lg font-bold text-slate-900">
                  Source Transparency &amp; Reality Check Summary
                </h3>
              </div>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                Confidence: {college.dataConfidence}
              </span>
            </div>

            <div className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900">
                Neutral Pros &amp; Caveats Summary
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {college.realityCheckSummary}
              </p>
            </div>

            <dl className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <dt className="text-xs font-medium text-slate-500">Source Type</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900">
                  {college.sourceType}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <dt className="text-xs font-medium text-slate-500">Last Verified Date</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900">
                  {formatVerifiedDate(college.lastVerifiedDate)}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <dt className="text-xs font-medium text-slate-500">Official Source</dt>
                <dd className="mt-1">
                  <a
                    href={college.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 underline hover:text-teal-800"
                  >
                    Open Verified Document ↗
                  </a>
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right 4 Columns: Consent-First Admission Enquiry Form */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800">
                Consent-First Enquiry
              </span>
              <span className="text-[11px] font-medium text-slate-500">Zero Spam</span>
            </div>

            <h2 className="mt-3 text-lg font-bold text-slate-900">
              Ask About {college.name}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Saved locally in this preview build (`collegesach_enquiries`) and only shared with
              your explicit consent.
            </p>

            {deletedMessage && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-700"
              >
                {deletedMessage}
              </div>
            )}

            {savedEnquiry ? (
              <div
                role="status"
                className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4"
              >
                <p className="text-sm font-bold text-emerald-900">
                  Enquiry Saved with Explicit Consent
                </p>
                <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                  Your enquiry for <strong>{savedEnquiry.targetCourse}</strong> has been stored
                  locally for preview &amp; Admin review.
                </p>

                <dl className="mt-3 space-y-1 border-t border-emerald-200/80 pt-3 text-xs text-slate-700">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Student:</dt>
                    <dd className="font-semibold text-slate-900">{savedEnquiry.studentName}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Contact:</dt>
                    <dd className="font-semibold text-slate-900">{savedEnquiry.contact}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Course:</dt>
                    <dd className="font-semibold text-slate-900">{savedEnquiry.targetCourse}</dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleDeleteEnquiry}
                    className="w-full cursor-pointer rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                  >
                    Delete my enquiry
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavedEnquiry(null)}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Submit another question
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} noValidate className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="enquiry-name"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Student Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="enquiry-name"
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="enquiry-contact"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Email or Phone <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="enquiry-contact"
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="e.g. aarav@example.com or 9876543210"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="enquiry-course"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Target Course
                  </label>
                  <select
                    id="enquiry-course"
                    value={targetCourse}
                    onChange={(e) => setTargetCourse(e.target.value as CourseName)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  >
                    {college.courses.map((course) => (
                      <option key={course.courseName} value={course.courseName}>
                        {course.courseName} ({course.durationYears} Years)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="enquiry-question"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Optional Question
                  </label>
                  <textarea
                    id="enquiry-question"
                    rows={3}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask about hostel rules, scholarship renewal, or fee schedule..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-700">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    <span>{CONSENT_NOTICE_TEXT}</span>
                  </label>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-semibold text-red-700">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!consentChecked}
                  className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                    consentChecked
                      ? "cursor-pointer bg-teal-700 text-white hover:bg-teal-800"
                      : "cursor-not-allowed bg-slate-200 text-slate-500"
                  }`}
                >
                  Submit Enquiry
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
