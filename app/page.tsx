import type { Metadata } from "next";
import HeroSearch from "./components/HeroSearch";

export const metadata: Metadata = {
  title: "CollegeSach — Discover · Compare · Verify · Decide",
  description:
    "Don't just find a college. Find out whether it's worth joining. Compare Indian colleges with transparent total costs, verified placements, and neutral reality checks.",
};

const REALITY_CHECK_CARDS = [
  {
    title: "Real Total Cost Breakdown",
    description:
      "See the complete out-of-pocket picture before you enroll: tuition fees, hostel rent, mess charges, refundable deposits, exam fees, and mandatory extras combined clearly.",
    badge: "01 · Cost Clarity",
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6 text-teal-700"
      >
        <path d="M6 3h12" />
        <path d="M6 8h12" />
        <path d="m6 13 8.5 8" />
        <path d="M6 13h3a4 4 0 0 0 0-8" />
      </svg>
    ),
  },
  {
    title: "Honest Placement Transparency",
    description:
      "Separate marketing headlines from reality. Review median vs. highest CTC, percentage of eligible students placed, internship conversions, and recruiter profiles.",
    badge: "02 · Outcome Check",
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6 text-teal-700"
      >
        <path d="M3 3v18h18" />
        <path d="m19 9-5 5-4-4-3 3" />
      </svg>
    ),
  },
  {
    title: "Verified Official Sources & Dates",
    description:
      "Every fee sheet, accreditation status, and placement disclosure is linked to its primary institutional notice, NIRF filing, or regulatory PDF with the exact date verified.",
    badge: "03 · Source Audit",
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6 text-teal-700"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
] as const;

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-white via-slate-50 to-slate-100/70">
        <div className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <p className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800">
            Independent Student-First Admission Platform · India
          </p>

          <h1 className="mx-auto mt-5 max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-tight">
            Don&apos;t just find a college. Find out whether it&apos;s worth joining.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Compare Indian colleges using transparent total costs (tuition + hostel + mess + extra
            charges), verified placement outcomes, and neutral side-by-side comparisons—without
            brochure spin.
          </p>

          <HeroSearch />
        </div>
      </section>

      {/* 3-Card Reality Check Section */}
      <section
        aria-labelledby="reality-check-heading"
        className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18"
      >
        <div className="mx-auto max-w-2xl text-center">
          <h2
            id="reality-check-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            How CollegeSach Reality Check Works
          </h2>
          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Built to answer the questions students and families actually need answered before paying
            an admission fee.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {REALITY_CHECK_CARDS.map((card) => (
            <article
              key={card.title}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50">
                  {card.icon}
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                  {card.badge}
                </span>
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-900">{card.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{card.description}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
