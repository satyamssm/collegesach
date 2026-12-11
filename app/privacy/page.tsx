import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy & Verification Policy | CollegeSach",
  description:
    "How CollegeSach verifies college costs and placements, our editorial independence policy, and our consent-first student enquiry privacy rules.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
        >
          ← Back to Home
        </Link>
      </nav>

      {/* Header */}
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Trust, Transparency &amp; Student Rights
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Privacy, Data Verification &amp; Editorial Independence
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          CollegeSach is built to help students and families make calm, evidence-backed admission
          decisions—without hidden fees, manipulated rankings, or unsolicited spam calls.
        </p>
      </header>

      <div className="mt-6 space-y-6">
        {/* Section 1: Data Verification */}
        <section
          aria-labelledby="verification-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8"
        >
          <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            01 · Data Verification Standard
          </span>
          <h2
            id="verification-heading"
            className="mt-3 text-xl font-bold text-slate-900"
          >
            How CollegeSach Verifies Cost &amp; Placement Data
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Marketing brochures often highlight tuition alone or quote a single highest package
            without explaining who actually received offers. We audit institutional records using
            a clear, repeatable standard:
          </p>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-700">
            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-600"
              />
              <span>
                <strong>Primary Official Sources:</strong> Fee breakdowns and scholarship rules are
                checked against official university fee circulars, admission prospectuses, and
                public NIRF, UGC, or AICTE mandatory disclosures.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-600"
              />
              <span>
                <strong>Real Out-of-Pocket Totals:</strong> Annual tuition is combined with hostel,
                mess, transport options, and one-time mandatory charges so you can see the true
                annual and full-degree commitment.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-600"
              />
              <span>
                <strong>Honest Gaps &amp; Last-Verified Dates:</strong> Every record displays its
                source type, data confidence level, and last-verified date. If a college has not
                published median or highest CTC figures, we display{" "}
                <em>&ldquo;Unavailable&rdquo;</em> rather than guessing.
              </span>
            </li>
          </ul>
        </section>

        {/* Section 2: Editorial Independence */}
        <section
          aria-labelledby="independence-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8"
        >
          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            02 · Editorial Independence Policy
          </span>
          <h2
            id="independence-heading"
            className="mt-3 text-xl font-bold text-slate-900"
          >
            Free for Students. Neutral in Every Comparison.
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              Core student tools on CollegeSach—including the college directory, Reality Check
              cost breakdowns, side-by-side comparisons, and the total fee calculator—remain{" "}
              <strong className="text-slate-900">free for students</strong>.
            </p>
            <p>
              If CollegeSach introduces sponsored placements or institutional referral
              partnerships in the future:
            </p>
            <ul className="space-y-2 text-slate-700">
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600"
                />
                <span>
                  Every paid listing or promoted placement will carry an unmistakable{" "}
                  <strong>&ldquo;Sponsored&rdquo; / &ldquo;Paid Listing&rdquo;</strong> label.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600"
                />
                <span>
                  Commercial partnerships will <strong>never</strong> alter objective fee numbers,
                  placement statistics, denominator notes, or verification badges.
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* Section 3: Student Enquiry Privacy Notice */}
        <section
          aria-labelledby="privacy-notice-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8"
        >
          <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            03 · Student Enquiry Privacy Notice
          </span>
          <h2
            id="privacy-notice-heading"
            className="mt-3 text-xl font-bold text-slate-900"
          >
            Consent-First Enquiries &amp; Zero Data Resale
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              You can browse, compare, and calculate college costs on CollegeSach without creating
              an account or sharing any personal details. When you choose to submit an admission
              enquiry on a college profile:
            </p>
            <ul className="space-y-2.5 text-slate-700">
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-600"
                />
                <span>
                  <strong>What We Collect:</strong> Only the fields you enter—Student Name, Email
                  or Phone number, Target Course, and your Optional Question—along with a
                  timestamp and consent record.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-600"
                />
                <span>
                  <strong>Explicit Opt-In Consent:</strong> The enquiry form requires you to
                  manually check an unchecked consent box before submission. Your details are
                  intended strictly for the single institution you selected.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-600"
                />
                <span>
                  <strong>No Third-Party Data Resale:</strong> We never sell, rent, or syndicate
                  student phone numbers or email addresses to third-party lead brokers or call
                  centers.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-600"
                />
                <span>
                  <strong>Your Right to Delete:</strong> In this preview build, enquiries are
                  stored solely in your browser&apos;s local storage (
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
                    collegesach_enquiries
                  </code>
                  ). You can delete an enquiry immediately after submitting via{" "}
                  <strong>&ldquo;Delete my enquiry&rdquo;</strong>, or clear saved enquiries from
                  the Admin preview desk or your browser settings at any time.
                </span>
              </li>
            </ul>
          </div>
        </section>
      </div>

      {/* Bottom CTA */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-teal-50/70 p-5 sm:p-6">
        <p className="text-sm font-medium text-teal-950">
          Ready to evaluate total college costs with transparent sources?
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/colleges"
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 sm:text-sm"
          >
            Browse Colleges →
          </Link>
          <Link
            href="/calculator"
            className="rounded-xl border border-teal-300 bg-white px-4 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100/60 sm:text-sm"
          >
            Open Fee Calculator
          </Link>
        </div>
      </div>
    </div>
  );
}
