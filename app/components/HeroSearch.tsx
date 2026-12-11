"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const COURSES = ["MCA", "BCA", "B.Tech", "MBA"] as const;
const REGIONS = ["Punjab", "Haryana", "Delhi NCR", "Chandigarh"] as const;

export default function HeroSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/colleges?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/colleges");
    }
  }

  return (
    <div className="mx-auto mt-8 max-w-3xl">
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Search colleges or courses"
        className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:flex-row sm:items-center"
      >
        <div className="relative flex flex-1 items-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-400"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <label htmlFor="college-search" className="sr-only">
            Search by college name or course
          </label>
          <input
            id="college-search"
            name="q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by college name or course (e.g. MCA, B.Tech, Chandigarh)..."
            className="w-full rounded-xl bg-transparent py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-base"
          />
        </div>
        <button
          type="submit"
          className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 sm:text-base"
        >
          Search Colleges
        </button>
      </form>

      <div className="mt-5 flex flex-col gap-3 text-left sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Courses:
          </span>
          {COURSES.map((course) => (
            <Link
              key={course}
              href={`/colleges?course=${encodeURIComponent(course)}`}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
            >
              {course}
            </Link>
          ))}
        </div>

        <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
          |
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Regions:
          </span>
          {REGIONS.map((region) => (
            <Link
              key={region}
              href={`/colleges?region=${encodeURIComponent(region)}`}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
            >
              {region}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
