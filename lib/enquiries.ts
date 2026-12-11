import { CourseName } from "@/data/colleges";

export const ENQUIRIES_STORAGE_KEY = "collegesach_enquiries";

export const CONSENT_NOTICE_TEXT =
  "I explicitly consent to CollegeSach storing my enquiry details and sharing them only with this selected institution for admission guidance. No spam or third-party resale.";

export interface CollegeEnquiry {
  id: string;
  collegeId: string;
  collegeSlug: string;
  collegeName: string;
  targetCourse: CourseName;
  studentName: string;
  contact: string;
  question: string;
  consentGiven: true;
  consentText: string;
  submittedAt: string;
}

export function readStoredEnquiries(): CollegeEnquiry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ENQUIRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CollegeEnquiry[]) : [];
  } catch {
    return [];
  }
}

export function saveEnquiryToStorage(enquiry: CollegeEnquiry): CollegeEnquiry[] {
  const existing = readStoredEnquiries();
  const next = [enquiry, ...existing];
  window.localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function deleteEnquiryFromStorage(enquiryId: string): CollegeEnquiry[] {
  const existing = readStoredEnquiries();
  const next = existing.filter((item) => item.id !== enquiryId);
  window.localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(next));
  return next;
}
