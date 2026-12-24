import type { Metadata } from "next";
import Link from "next/link";
import { fetchCatalogWithStatus } from "@/lib/collegeStore";
import Navbar from "./components/Navbar";
import "./globals.css";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://collegesach.in";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "CollegeSach — Discover · Compare · Verify · Decide",
  description:
    "Independent, student-first college discovery and admission decision platform in India. Transparent total costs, verified placement outcomes, and neutral comparisons.",
  openGraph: {
    type: "website",
    siteName: "CollegeSach",
    title: "CollegeSach — Discover · Compare · Verify · Decide",
    description:
      "Compare Indian colleges with transparent total costs (tuition + hostel + mess + extras) and verified placement outcomes.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { isSampleFallback } = await fetchCatalogWithStatus();

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col overflow-x-hidden bg-slate-50 text-slate-900">
        {/* Top Development / Data Source Notice Banner */}
        {isSampleFallback ? (
          <div
            role="region"
            aria-label="Development notice"
            className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 sm:text-sm"
          >
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 shrink-0 rounded-full bg-amber-500"
              />
              Preview Build (Sample Fallback Mode): Sample data is displayed for layout testing. No
              real college fees or placement claims are fabricated.
            </span>
          </div>
        ) : (
          <div
            role="region"
            aria-label="Live catalog status"
            className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-center text-xs font-medium text-emerald-900 sm:text-sm"
          >
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-600"
              />
              Live Catalog Mode: Connected to Supabase. Check each institution&apos;s verification
              badge and last-verified date before deciding.
            </span>
          </div>
        )}

        <Navbar />

        <main className="flex-1">{children}</main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                CollegeSach{" "}
                <span className="font-normal text-slate-500">
                  · Discover · Compare · Verify · Decide
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Independent student decision tool — paid listings will always be clearly labelled
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 sm:text-sm">
              <Link href="/colleges" className="hover:text-teal-700">
                Colleges
              </Link>
              <Link href="/compare" className="hover:text-teal-700">
                Compare
              </Link>
              <Link href="/calculator" className="hover:text-teal-700">
                Calculator
              </Link>
              <Link href="/privacy" className="hover:text-teal-700">
                Privacy &amp; Verification Policy
              </Link>
              <Link href="/admin" className="hover:text-teal-700">
                Admin
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
