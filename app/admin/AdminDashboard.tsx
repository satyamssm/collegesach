"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  College,
  DataConfidence,
  SAMPLE_COLLEGES,
  formatVerifiedDate,
} from "@/data/colleges";
import {
  COLLEGES_UPDATED_EVENT,
  deleteCollege,
  exportCollegesAsJSON,
  resetToDefaultSampleData,
  upsertCollege,
} from "@/lib/collegeStore";
import {
  CollegeEnquiry,
  ENQUIRIES_STORAGE_KEY,
  deleteEnquiryFromStorage,
  readStoredEnquiries,
} from "@/lib/enquiries";
import { useColleges } from "@/lib/useCollegeStore";
import CollegeEditorForm from "./CollegeEditorForm";

const ADMIN_SESSION_KEY = "collegesach_admin_unlocked";
const ADMIN_PASSCODE_SESSION_KEY = "collegesach_admin_passcode";
const EXPECTED_PASSCODE =
  process.env.NEXT_PUBLIC_ADMIN_PASSCODE || "collegesach2026";

type AdminTab = "colleges" | "enquiries" | "sync-queue";

interface SyncQueueUniversityRef {
  id: string;
  slug: string;
  name: string;
  official_url: string;
  data_confidence: string;
}

interface SyncQueueItem {
  id: string;
  university_id: string;
  source_url: string;
  fetched_hash: string;
  proposed_payload: Record<string, unknown>;
  diff_summary: string;
  status: "pending" | "approved" | "rejected";
  fetched_at: string;
  reviewed_at: string | null;
  universities?: SyncQueueUniversityRef | SyncQueueUniversityRef[] | null;
}

function getQueueUniversity(item: SyncQueueItem): SyncQueueUniversityRef | null {
  if (!item.universities) return null;
  if (Array.isArray(item.universities)) return item.universities[0] ?? null;
  return item.universities;
}

function confidenceBadgeClass(confidence: DataConfidence): string {
  if (confidence === "Officially Verified" || confidence === "Verified") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
  if (confidence === "Partially Verified") {
    return "border-teal-200 bg-teal-50 text-teal-800";
  }
  if (confidence === "Needs Official Check") {
    return "border-orange-200 bg-orange-50 text-orange-800";
  }
  return "border-amber-200 bg-amber-50 text-amber-800";
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

function formatSubmittedAt(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminDashboard() {
  const liveColleges = useColleges(SAMPLE_COLLEGES);

  const [authChecked, setAuthChecked] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("colleges");
  const [editingCollege, setEditingCollege] = useState<College | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingDeleteSlug, setPendingDeleteSlug] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [enquiries, setEnquiries] = useState<CollegeEnquiry[]>([]);
  const [adminPasscode, setAdminPasscode] = useState<string>("");
  const [syncQueueConfigured, setSyncQueueConfigured] = useState<boolean>(true);
  const [syncQueueItems, setSyncQueueItems] = useState<SyncQueueItem[]>([]);
  const [syncQueueLoading, setSyncQueueLoading] = useState<boolean>(false);
  const [syncQueueError, setSyncQueueError] = useState<string | null>(null);
  const [processingQueueId, setProcessingQueueId] = useState<string | null>(null);

  const loadSyncQueue = useCallback(async (passcode: string) => {
    if (!passcode) return;
    setSyncQueueLoading(true);
    setSyncQueueError(null);
    try {
      const response = await fetch("/api/admin/sync-queue", {
        headers: {
          "x-admin-passcode": passcode,
        },
      });
      const json = (await response.json()) as {
        configured?: boolean;
        items?: SyncQueueItem[];
        error?: string;
      };
      if (!response.ok) {
        setSyncQueueError(json.error || "Failed to load sync review queue.");
        setSyncQueueLoading(false);
        return;
      }
      setSyncQueueConfigured(Boolean(json.configured));
      setSyncQueueItems(Array.isArray(json.items) ? json.items : []);
    } catch {
      setSyncQueueError("Network error while loading sync review queue.");
    } finally {
      setSyncQueueLoading(false);
    }
  }, []);

  // Check sessionStorage on mount
  useEffect(() => {
    try {
      const unlocked =
        window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
      const storedPasscode =
        window.sessionStorage.getItem(ADMIN_PASSCODE_SESSION_KEY) ||
        (unlocked ? EXPECTED_PASSCODE : "");
      setIsUnlocked(unlocked);
      setAdminPasscode(storedPasscode);
    } catch {
      setIsUnlocked(false);
    }
    setAuthChecked(true);
  }, []);

  // Load enquiries & sync queue on unlock
  useEffect(() => {
    if (!isUnlocked) return;
    const syncEnquiries = () => {
      setEnquiries(readStoredEnquiries());
    };
    syncEnquiries();
    if (adminPasscode) {
      void loadSyncQueue(adminPasscode);
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === ENQUIRIES_STORAGE_KEY) {
        syncEnquiries();
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [isUnlocked, adminPasscode, loadSyncQueue]);

  function handleUnlockSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError(null);

    const entered = passcodeInput.trim();
    if (entered === EXPECTED_PASSCODE) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
      window.sessionStorage.setItem(ADMIN_PASSCODE_SESSION_KEY, entered);
      setAdminPasscode(entered);
      setIsUnlocked(true);
      setPasscodeInput("");
    } else {
      setAuthError("Incorrect preview passcode. Please try again.");
    }
  }

  function handleSignOut() {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.sessionStorage.removeItem(ADMIN_PASSCODE_SESSION_KEY);
    setAdminPasscode("");
    setIsUnlocked(false);
    setIsFormOpen(false);
    setEditingCollege(null);
    setStatusMessage(null);
  }

  async function handleReviewAction(
    itemId: string,
    action: "approve" | "reject",
    universityName: string
  ) {
    setProcessingQueueId(itemId);
    setSyncQueueError(null);
    setStatusMessage(null);

    try {
      const response = await fetch(
        `/api/admin/sync-queue/${encodeURIComponent(itemId)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-passcode": adminPasscode || EXPECTED_PASSCODE,
          },
          body: JSON.stringify({ action }),
        }
      );

      const json = (await response.json()) as {
        ok?: boolean;
        status?: string;
        error?: string;
      };

      if (!response.ok) {
        setSyncQueueError(json.error || `Failed to ${action} sync item.`);
        return;
      }

      setSyncQueueItems((prev) => prev.filter((item) => item.id !== itemId));
      if (action === "approve") {
        window.dispatchEvent(new CustomEvent(COLLEGES_UPDATED_EVENT));
        setStatusMessage(
          `Approved and applied verified update for "${universityName}".`
        );
      } else {
        setStatusMessage(`Rejected sync proposal for "${universityName}".`);
      }
    } catch {
      setSyncQueueError(`Network error while trying to ${action} item.`);
    } finally {
      setProcessingQueueId(null);
    }
  }

  function handleOpenCreate() {
    setEditingCollege(null);
    setIsFormOpen(true);
    setStatusMessage(null);
  }

  function handleOpenEdit(college: College) {
    setEditingCollege(college);
    setIsFormOpen(true);
    setStatusMessage(null);
  }

  function handleSaveCollege(college: College) {
    upsertCollege(college);
    setIsFormOpen(false);
    setEditingCollege(null);
    setStatusMessage(`Saved "${college.name}" to browser storage.`);
  }

  function handleDeleteCollege(slug: string, name: string) {
    deleteCollege(slug);
    setPendingDeleteSlug(null);
    setStatusMessage(`Deleted "${name}" from the local directory.`);
  }

  function handleResetDefaults() {
    resetToDefaultSampleData();
    setConfirmReset(false);
    setIsFormOpen(false);
    setEditingCollege(null);
    setStatusMessage("Reset college directory back to default sample data.");
  }

  function handleExportJson() {
    downloadFile(
      "collegesach-data.json",
      exportCollegesAsJSON(),
      "application/json;charset=utf-8"
    );
    setStatusMessage("Exported collegesach-data.json.");
  }

  function handleDeleteEnquiry(id: string) {
    const next = deleteEnquiryFromStorage(id);
    setEnquiries(next);
    setStatusMessage("Deleted enquiry from localStorage.");
  }

  function handleExportEnquiriesCsv() {
    const headers = [
      "ID",
      "Student Name",
      "Contact",
      "Target College",
      "Target Course",
      "Question",
      "Consent Given",
      "Submitted At",
    ];

    const rows = enquiries.map((item) =>
      [
        item.id,
        item.studentName,
        item.contact,
        item.collegeName,
        item.targetCourse,
        item.question,
        item.consentGiven ? "Consented" : "No",
        item.submittedAt,
      ]
        .map(escapeCsvCell)
        .join(",")
    );

    const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
    downloadFile(
      "collegesach-enquiries.csv",
      csv,
      "text/csv;charset=utf-8"
    );
    setStatusMessage("Exported collegesach-enquiries.csv.");
  }

  if (!authChecked) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Checking preview admin session...
        </div>
      </div>
    );
  }

  if (!isUnlocked) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>

          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-teal-700">
            Preview Verification Desk
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Admin Passcode Lock
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Enter the preview admin passcode to manage college listings, verify source dates,
            and inspect consent-logged student enquiries.
          </p>

          <form onSubmit={handleUnlockSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-passcode"
                className="block text-xs font-semibold text-slate-700"
              >
                Admin Passcode
              </label>
              <input
                id="admin-passcode"
                type="password"
                required
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter preview passcode"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs font-semibold text-red-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full cursor-pointer rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
            >
              Unlock Admin Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Preview Admin Mode Banner */}
      <div
        role="status"
        className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 sm:text-sm"
      >
        Preview Admin Mode: Changes are saved in your browser&apos;s localStorage. Export JSON to
        back up data before deploying or connecting Supabase.
      </div>

      {/* Header + Sign Out */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Admin &amp; Source Verification Desk
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            CollegeSach Admin Panel
          </h1>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
        >
          Sign Out
        </button>
      </div>

      {/* Status Toast */}
      {statusMessage && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="cursor-pointer text-emerald-700 hover:text-emerald-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "colleges"}
          onClick={() => setActiveTab("colleges")}
          className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "colleges"
              ? "bg-teal-700 text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Manage Colleges ({liveColleges.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "enquiries"}
          onClick={() => setActiveTab("enquiries")}
          className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "enquiries"
              ? "bg-teal-700 text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Student Enquiries ({enquiries.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "sync-queue"}
          onClick={() => setActiveTab("sync-queue")}
          className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "sync-queue"
              ? "bg-teal-700 text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Sync Review Queue ({syncQueueItems.length})
        </button>
      </div>

      {/* Tab 1: Manage Colleges */}
      {activeTab === "colleges" && (
        <div className="mt-6 space-y-6">
          {/* Top Utility Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleOpenCreate}
              className="cursor-pointer rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 sm:text-sm"
            >
              + Add New College
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
              >
                Export JSON
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5">
                  <span className="text-xs font-semibold text-red-800">
                    Reset all edits?
                  </span>
                  <button
                    type="button"
                    onClick={handleResetDefaults}
                    className="cursor-pointer rounded-lg bg-red-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="cursor-pointer text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                >
                  Reset to Sample Defaults
                </button>
              )}
            </div>
          </div>

          {/* Add / Edit Form */}
          {isFormOpen && (
            <CollegeEditorForm
              key={editingCollege?.id ?? "new-college"}
              initialCollege={editingCollege}
              existingSlugs={liveColleges.map((c) => c.slug)}
              onSave={handleSaveCollege}
              onCancel={() => {
                setIsFormOpen(false);
                setEditingCollege(null);
              }}
            />
          )}

          {/* Colleges List */}
          {liveColleges.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No colleges in local directory.
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Add a new college or click &ldquo;Reset to Sample Defaults&rdquo; above.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {liveColleges.map((college) => {
                const isConfirmingDelete = pendingDeleteSlug === college.slug;

                return (
                  <article
                    key={college.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${confidenceBadgeClass(
                            college.dataConfidence
                          )}`}
                        >
                          {college.dataConfidence}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                          {college.courses.length}{" "}
                          {college.courses.length === 1 ? "course" : "courses"} (
                          {college.courses.map((c) => c.courseName).join(", ")})
                        </span>
                        <span className="text-xs text-slate-500">
                          Last Verified: {formatVerifiedDate(college.lastVerifiedDate)}
                        </span>
                      </div>

                      <Link
                        href={`/colleges/${encodeURIComponent(college.slug)}`}
                        className="mt-2 block text-base font-bold text-slate-900 hover:text-teal-700"
                      >
                        {college.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {college.city}, {college.state} · {college.institutionType} ·{" "}
                        <span className="font-mono text-[11px] text-slate-500">
                          /{college.slug}
                        </span>
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(college)}
                        className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                      >
                        Edit
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteCollege(college.slug, college.name)
                            }
                            className="cursor-pointer rounded-lg bg-red-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-800"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteSlug(null)}
                            className="cursor-pointer px-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteSlug(college.slug)}
                          className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Student Enquiries */}
      {activeTab === "enquiries" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600 sm:text-sm">
              Enquiries saved locally under{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
                collegesach_enquiries
              </code>{" "}
              with explicit student consent.
            </p>

            <button
              type="button"
              disabled={enquiries.length === 0}
              onClick={handleExportEnquiriesCsv}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                enquiries.length > 0
                  ? "cursor-pointer border border-slate-300 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                  : "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400"
              }`}
            >
              Export Enquiries CSV
            </button>
          </div>

          {enquiries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No student enquiries saved yet
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Submit a consent-first enquiry on any college&apos;s Reality Check page to inspect
                it here.
              </p>
              <Link
                href="/colleges"
                className="mt-4 inline-flex rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Browse Colleges →
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Target College &amp; Course</th>
                    <th className="px-4 py-3">Question</th>
                    <th className="px-4 py-3">Consent</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enquiries.map((item) => (
                    <tr key={item.id} className="align-top hover:bg-slate-50/50">
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900">
                          {item.studentName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {item.contact}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/colleges/${encodeURIComponent(item.collegeSlug)}`}
                          className="font-semibold text-teal-800 hover:underline"
                        >
                          {item.collegeName}
                        </Link>
                        <p className="mt-0.5 text-xs font-medium text-slate-600">
                          Course: {item.targetCourse}
                        </p>
                      </td>
                      <td className="max-w-xs px-4 py-3.5 text-xs leading-relaxed text-slate-700">
                        {item.question || (
                          <span className="text-slate-400">No question</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          {item.consentGiven ? "Consented" : "Pending"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatSubmittedAt(item.submittedAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteEnquiry(item.id)}
                          className="cursor-pointer rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                        >
                          Delete Enquiry
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Sync Review Queue */}
      {activeTab === "sync-queue" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600 sm:text-sm">
              Pending official-source updates submitted via{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
                POST /api/sync/ingest
              </code>{" "}
              awaiting human verification.
            </p>

            <button
              type="button"
              disabled={syncQueueLoading}
              onClick={() =>
                void loadSyncQueue(adminPasscode || EXPECTED_PASSCODE)
              }
              className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50"
            >
              {syncQueueLoading ? "Refreshing..." : "Refresh Queue"}
            </button>
          </div>

          {syncQueueError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
            >
              {syncQueueError}
            </div>
          )}

          {!syncQueueConfigured ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
              <h2 className="text-sm font-bold text-amber-950">
                Supabase Server Credentials Not Configured
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-amber-900">
                Set{" "}
                <code className="rounded bg-white/80 px-1.5 py-0.5">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>
                ,{" "}
                <code className="rounded bg-white/80 px-1.5 py-0.5">
                  SUPABASE_SERVICE_ROLE_KEY
                </code>
                , and{" "}
                <code className="rounded bg-white/80 px-1.5 py-0.5">
                  SYNC_INGEST_SECRET
                </code>{" "}
                in your environment variables to load and review queued updates from{" "}
                <code className="rounded bg-white/80 px-1.5 py-0.5">
                  public.sync_queue
                </code>
                .
              </p>
            </div>
          ) : syncQueueLoading && syncQueueItems.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              Loading pending sync items...
            </div>
          ) : syncQueueItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No pending sync items in queue
              </p>
              <p className="mt-1 text-xs text-slate-600">
                When your official-source ingestion job posts a new diff to{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">
                  /api/sync/ingest
                </code>
                , it will appear here for approval.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {syncQueueItems.map((item) => {
                const uni = getQueueUniversity(item);
                const uniName = uni?.name || item.university_id;
                const isProcessing = processingQueueId === item.id;

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            Pending Review
                          </span>
                          {uni?.data_confidence && (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                              Current: {uni.data_confidence}
                            </span>
                          )}
                          <span className="text-xs text-slate-500">
                            Fetched: {formatSubmittedAt(item.fetched_at)}
                          </span>
                        </div>

                        <h2 className="mt-2 text-lg font-bold text-slate-900">
                          {uniName}
                        </h2>

                        <p className="mt-1 text-xs text-slate-600">
                          Source:{" "}
                          <a
                            href={item.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-teal-700 underline hover:text-teal-800"
                          >
                            {item.source_url} ↗
                          </a>
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() =>
                            void handleReviewAction(item.id, "reject", uniName)
                          }
                          className="cursor-pointer rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() =>
                            void handleReviewAction(item.id, "approve", uniName)
                          }
                          className="cursor-pointer rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isProcessing ? "Applying..." : "Approve & Apply"}
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                        Diff Summary
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {item.diff_summary}
                      </p>
                    </div>

                    <div className="mt-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                        Proposed Payload
                      </p>
                      <pre className="mt-1.5 max-h-64 overflow-auto rounded-xl border border-slate-200 bg-slate-900 p-3.5 text-xs text-slate-100">
                        {JSON.stringify(item.proposed_payload, null, 2)}
                      </pre>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
