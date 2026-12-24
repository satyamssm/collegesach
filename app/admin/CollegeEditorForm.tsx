"use client";

import { FormEvent, useState } from "react";
import {
  College,
  CourseName,
  CourseOffering,
  DataConfidence,
  InstitutionType,
  RegionState,
  Scholarship,
} from "@/data/colleges";
import { slugifyCollegeName } from "@/lib/collegeStore";

interface CollegeEditorFormProps {
  initialCollege: College | null;
  existingSlugs: string[];
  onSave: (college: College) => void;
  onCancel: () => void;
}

const REGION_OPTIONS: RegionState[] = [
  "Punjab",
  "Haryana",
  "Delhi NCR",
  "Chandigarh",
];

const INSTITUTION_TYPES: InstitutionType[] = [
  "Private University",
  "Private College",
];

const CONFIDENCE_OPTIONS: DataConfidence[] = [
  "Sample Placeholder",
  "Needs Official Check",
  "Partially Verified",
  "Officially Verified",
  "Verified",
];

const COURSE_OPTIONS: CourseName[] = ["MCA", "BCA", "B.Tech", "MBA"];

function createBlankCourse(courseName: CourseName = "MCA"): CourseOffering {
  return {
    courseName,
    durationYears: courseName === "B.Tech" ? 4 : courseName === "BCA" ? 3 : 2,
    annualTuition: 100000,
    annualHostel: 50000,
    annualMess: 36000,
    annualTransport: 20000,
    oneTimeCharges: 15000,
    eligibility: "",
    medianPackageLPA: null,
    averagePackageLPA: null,
    highestPackageLPA: null,
    placementRatePercent: null,
    placementDenominatorNote: "",
    placementReportingYear: "2025-26",
  };
}

function createBlankScholarship(): Scholarship {
  return {
    name: "",
    maxWaiverPercent: 20,
    condition: "",
    officialUrl: "https://example.edu/scholarships",
  };
}

function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export default function CollegeEditorForm({
  initialCollege,
  existingSlugs,
  onSave,
  onCancel,
}: CollegeEditorFormProps) {
  const isEditing = initialCollege !== null;

  const [name, setName] = useState(initialCollege?.name ?? "");
  const [slug, setSlug] = useState(initialCollege?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(isEditing);
  const [city, setCity] = useState(initialCollege?.city ?? "");
  const [state, setState] = useState<RegionState>(
    initialCollege?.state ?? "Punjab"
  );
  const [institutionType, setInstitutionType] = useState<InstitutionType>(
    initialCollege?.institutionType ?? "Private University"
  );

  const [sourceUrl, setSourceUrl] = useState(
    initialCollege?.sourceUrl ?? "https://example.edu/official-fee-disclosure"
  );
  const [sourceType, setSourceType] = useState(
    initialCollege?.sourceType ?? "Official Fee Circular"
  );
  const [lastVerifiedDate, setLastVerifiedDate] = useState(
    initialCollege?.lastVerifiedDate ?? new Date().toISOString().slice(0, 10)
  );
  const [dataConfidence, setDataConfidence] = useState<DataConfidence>(
    initialCollege?.dataConfidence ?? "Sample Placeholder"
  );
  const [realityCheckSummary, setRealityCheckSummary] = useState(
    initialCollege?.realityCheckSummary ?? ""
  );

  const [courses, setCourses] = useState<CourseOffering[]>(
    initialCollege?.courses.length
      ? initialCollege.courses.map((c) => ({ ...c }))
      : [createBlankCourse("MCA")]
  );

  const [scholarships, setScholarships] = useState<Scholarship[]>(
    initialCollege?.scholarships.map((s) => ({ ...s })) ?? []
  );

  const [formError, setFormError] = useState<string | null>(null);

  function handleNameChange(newName: string) {
    setName(newName);
    if (!slugManuallyEdited) {
      setSlug(slugifyCollegeName(newName));
    }
  }

  function updateCourse(
    index: number,
    patch: Partial<CourseOffering>
  ) {
    setCourses((prev) =>
      prev.map((course, idx) =>
        idx === index ? { ...course, ...patch } : course
      )
    );
  }

  function addCourse() {
    const used = new Set(courses.map((c) => c.courseName));
    const nextName =
      COURSE_OPTIONS.find((opt) => !used.has(opt)) ?? "B.Tech";
    setCourses((prev) => [...prev, createBlankCourse(nextName)]);
  }

  function removeCourse(index: number) {
    if (courses.length <= 1) return;
    setCourses((prev) => prev.filter((_, idx) => idx !== index));
  }

  function updateScholarship(
    index: number,
    patch: Partial<Scholarship>
  ) {
    setScholarships((prev) =>
      prev.map((s, idx) => (idx === index ? { ...s, ...patch } : s))
    );
  }

  function addScholarship() {
    setScholarships((prev) => [...prev, createBlankScholarship()]);
  }

  function removeScholarship(index: number) {
    setScholarships((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const cleanedSlug = slugifyCollegeName(slug.trim() || trimmedName);
    const trimmedCity = city.trim();

    if (!trimmedName) {
      setFormError("College name is required.");
      return;
    }
    if (!cleanedSlug) {
      setFormError("A valid URL slug is required.");
      return;
    }
    if (
      existingSlugs.some(
        (existing) =>
          existing === cleanedSlug && existing !== initialCollege?.slug
      )
    ) {
      setFormError(
        `Another college already uses slug "${cleanedSlug}". Choose a unique slug.`
      );
      return;
    }
    if (!trimmedCity) {
      setFormError("City is required.");
      return;
    }
    if (courses.length === 0) {
      setFormError("Add at least one course offering.");
      return;
    }

    const courseNamesSeen = new Set<CourseName>();
    for (const course of courses) {
      if (courseNamesSeen.has(course.courseName)) {
        setFormError(
          `Duplicate course "${course.courseName}". Each course offering should appear once.`
        );
        return;
      }
      courseNamesSeen.add(course.courseName);
    }

    const sanitizedScholarships = scholarships
      .filter((s) => s.name.trim().length > 0)
      .map((s) => ({
        name: s.name.trim(),
        maxWaiverPercent: Math.min(100, Math.max(0, Number(s.maxWaiverPercent) || 0)),
        condition: s.condition.trim() || "Refer to official scholarship circular.",
        officialUrl: s.officialUrl.trim() || sourceUrl.trim(),
      }));

    const collegeId =
      initialCollege?.id ??
      (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `college-${crypto.randomUUID().slice(0, 8)}`
        : `college-${Date.now()}`);

    const saved: College = {
      id: collegeId,
      slug: cleanedSlug,
      name: trimmedName,
      city: trimmedCity,
      state,
      institutionType,
      courses: courses.map((c) => ({
        ...c,
        durationYears: Math.max(1, Number(c.durationYears) || 1),
        annualTuition: c.annualTuition === null ? null : Math.max(0, Number(c.annualTuition) || 0),
        annualHostel: c.annualHostel === null ? null : Math.max(0, Number(c.annualHostel) || 0),
        annualMess: c.annualMess === null ? null : Math.max(0, Number(c.annualMess) || 0),
        annualTransport:
          c.annualTransport === null ? null : Math.max(0, Number(c.annualTransport) || 0),
        oneTimeCharges:
          c.oneTimeCharges === null ? null : Math.max(0, Number(c.oneTimeCharges) || 0),
        eligibility: c.eligibility.trim() || "Refer to institutional prospectus.",
        placementDenominatorNote:
          c.placementDenominatorNote.trim() ||
          "Placement denominator note not specified.",
        placementReportingYear: c.placementReportingYear.trim() || "2025-26",
      })),
      scholarships: sanitizedScholarships,
      sourceUrl: sourceUrl.trim() || "https://example.edu/source",
      sourceType: sourceType.trim() || "Official Source",
      lastVerifiedDate:
        lastVerifiedDate || new Date().toISOString().slice(0, 10),
      dataConfidence,
      realityCheckSummary:
        realityCheckSummary.trim() ||
        "Verify current fee circulars and placement denominators before admission.",
    };

    onSave(saved);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            {isEditing ? "Edit College Entry" : "Add New College Entry"}
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-slate-900">
            {isEditing ? initialCollege.name : "New Institution Record"}
          </h2>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>

      {/* Basic Info */}
      <fieldset className="mt-5 space-y-4">
        <legend className="text-xs font-bold uppercase tracking-wider text-slate-700">
          1. Basic Information
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="admin-college-name"
              className="block text-xs font-semibold text-slate-700"
            >
              College Name *
            </label>
            <input
              id="admin-college-name"
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. [Sample] Doaba Technical University"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="admin-college-slug"
                className="block text-xs font-semibold text-slate-700"
              >
                URL Slug *
              </label>
              <button
                type="button"
                onClick={() => {
                  setSlugManuallyEdited(false);
                  setSlug(slugifyCollegeName(name));
                }}
                className="cursor-pointer text-[11px] font-semibold text-teal-700 hover:underline"
              >
                Auto-generate
              </button>
            </div>
            <input
              id="admin-college-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugManuallyEdited(true);
                setSlug(e.target.value);
              }}
              placeholder="sample-doaba-technical-university"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-college-city"
              className="block text-xs font-semibold text-slate-700"
            >
              City *
            </label>
            <input
              id="admin-college-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Jalandhar"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="admin-college-state"
                className="block text-xs font-semibold text-slate-700"
              >
                State / Region
              </label>
              <select
                id="admin-college-state"
                value={state}
                onChange={(e) => setState(e.target.value as RegionState)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {REGION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-college-type"
                className="block text-xs font-semibold text-slate-700"
              >
                Institution Type
              </label>
              <select
                id="admin-college-type"
                value={institutionType}
                onChange={(e) =>
                  setInstitutionType(e.target.value as InstitutionType)
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {INSTITUTION_TYPES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </fieldset>

      {/* Verification Info */}
      <fieldset className="mt-6 space-y-4 border-t border-slate-100 pt-5">
        <legend className="text-xs font-bold uppercase tracking-wider text-slate-700">
          2. Verification &amp; Reality Check Summary
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="admin-source-url"
              className="block text-xs font-semibold text-slate-700"
            >
              Official Source URL
            </label>
            <input
              id="admin-source-url"
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-source-type"
              className="block text-xs font-semibold text-slate-700"
            >
              Source Type
            </label>
            <input
              id="admin-source-type"
              type="text"
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
              placeholder="e.g. Official Fee PDF / NIRF Filing"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-verified-date"
              className="block text-xs font-semibold text-slate-700"
            >
              Last Verified Date
            </label>
            <input
              id="admin-verified-date"
              type="date"
              value={lastVerifiedDate}
              onChange={(e) => setLastVerifiedDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-confidence"
              className="block text-xs font-semibold text-slate-700"
            >
              Data Confidence
            </label>
            <select
              id="admin-confidence"
              value={dataConfidence}
              onChange={(e) =>
                setDataConfidence(e.target.value as DataConfidence)
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {CONFIDENCE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-summary"
            className="block text-xs font-semibold text-slate-700"
          >
            Reality Check Summary (neutral pros &amp; caveats)
          </label>
          <textarea
            id="admin-summary"
            rows={2}
            value={realityCheckSummary}
            onChange={(e) => setRealityCheckSummary(e.target.value)}
            placeholder="Summarize total cost transparency, placement caveats, or renewal rules..."
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>
      </fieldset>

      {/* Course Offerings */}
      <fieldset className="mt-6 space-y-4 border-t border-slate-100 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="text-xs font-bold uppercase tracking-wider text-slate-700">
            3. Course Offerings ({courses.length})
          </legend>
          <button
            type="button"
            onClick={addCourse}
            className="cursor-pointer rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
          >
            + Add Course
          </button>
        </div>

        <div className="space-y-4">
          {courses.map((course, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <span className="text-xs font-bold text-slate-800">
                  Course #{idx + 1} — {course.courseName}
                </span>
                {courses.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeCourse(idx)}
                    className="cursor-pointer text-xs font-semibold text-red-700 hover:underline"
                  >
                    Remove Course
                  </button>
                )}
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Course Name
                  </label>
                  <select
                    value={course.courseName}
                    onChange={(e) =>
                      updateCourse(idx, {
                        courseName: e.target.value as CourseName,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    {COURSE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Duration (Years)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={course.durationYears}
                    onChange={(e) =>
                      updateCourse(idx, {
                        durationYears: Number(e.target.value) || 1,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Annual Tuition (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={course.annualTuition ?? ""}
                    onChange={(e) =>
                      updateCourse(idx, {
                        annualTuition: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Pending verification"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Annual Hostel (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={course.annualHostel ?? ""}
                    onChange={(e) =>
                      updateCourse(idx, {
                        annualHostel: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Pending verification"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Annual Mess (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={course.annualMess ?? ""}
                    onChange={(e) =>
                      updateCourse(idx, {
                        annualMess: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Pending verification"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Annual Transport (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={course.annualTransport ?? ""}
                    onChange={(e) =>
                      updateCourse(idx, {
                        annualTransport: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Pending verification"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    One-Time Charges (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={course.oneTimeCharges ?? ""}
                    onChange={(e) =>
                      updateCourse(idx, {
                        oneTimeCharges: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Pending verification"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Reporting Year
                  </label>
                  <input
                    type="text"
                    value={course.placementReportingYear}
                    onChange={(e) =>
                      updateCourse(idx, {
                        placementReportingYear: e.target.value,
                      })
                    }
                    placeholder="2025-26"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Median CTC (LPA, blank=null)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={course.medianPackageLPA ?? ""}
                    onChange={(e) =>
                      updateCourse(idx, {
                        medianPackageLPA: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Unavailable"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Average CTC (LPA, blank=null)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={course.averagePackageLPA ?? ""}
                    onChange={(e) =>
                      updateCourse(idx, {
                        averagePackageLPA: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Unavailable"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Highest CTC (LPA, blank=null)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={course.highestPackageLPA ?? ""}
                    onChange={(e) =>
                      updateCourse(idx, {
                        highestPackageLPA: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Unavailable"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Placement Rate (%, blank=null)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={course.placementRatePercent ?? ""}
                    onChange={(e) =>
                      updateCourse(idx, {
                        placementRatePercent: parseNullableNumber(e.target.value),
                      })
                    }
                    placeholder="Unavailable"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Eligibility
                  </label>
                  <input
                    type="text"
                    value={course.eligibility}
                    onChange={(e) =>
                      updateCourse(idx, { eligibility: e.target.value })
                    }
                    placeholder="e.g. 10+2 PCM with 60% aggregate"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Placement Denominator Note
                  </label>
                  <input
                    type="text"
                    value={course.placementDenominatorNote}
                    onChange={(e) =>
                      updateCourse(idx, {
                        placementDenominatorNote: e.target.value,
                      })
                    }
                    placeholder="e.g. Based on eligible participating students"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      {/* Scholarships */}
      <fieldset className="mt-6 space-y-4 border-t border-slate-100 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="text-xs font-bold uppercase tracking-wider text-slate-700">
            4. Scholarships ({scholarships.length})
          </legend>
          <button
            type="button"
            onClick={addScholarship}
            className="cursor-pointer rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
          >
            + Add Scholarship
          </button>
        </div>

        {scholarships.length === 0 ? (
          <p className="text-xs text-slate-500">
            No scholarships added yet. Click &ldquo;+ Add Scholarship&rdquo; to list waivers.
          </p>
        ) : (
          <div className="space-y-3">
            {scholarships.map((sch, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 pb-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Scholarship #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeScholarship(idx)}
                    className="cursor-pointer text-xs font-semibold text-red-700 hover:underline"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Scholarship Name
                    </label>
                    <input
                      type="text"
                      value={sch.name}
                      onChange={(e) =>
                        updateScholarship(idx, { name: e.target.value })
                      }
                      placeholder="Merit Waiver"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Max Waiver (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={sch.maxWaiverPercent}
                      onChange={(e) =>
                        updateScholarship(idx, {
                          maxWaiverPercent: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Condition
                    </label>
                    <input
                      type="text"
                      value={sch.condition}
                      onChange={(e) =>
                        updateScholarship(idx, { condition: e.target.value })
                      }
                      placeholder="90%+ aggregate; 7.5 CGPA renewal"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Official URL
                    </label>
                    <input
                      type="url"
                      value={sch.officialUrl}
                      onChange={(e) =>
                        updateScholarship(idx, { officialUrl: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </fieldset>

      {formError && (
        <p role="alert" className="mt-4 text-xs font-semibold text-red-700">
          {formError}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="cursor-pointer rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
        >
          {isEditing ? "Save Changes" : "Create College"}
        </button>
      </div>
    </form>
  );
}
