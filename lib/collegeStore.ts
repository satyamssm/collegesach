import { College, SAMPLE_COLLEGES } from "@/data/colleges";

export const COLLEGES_STORAGE_KEY = "collegesach_colleges_v1";
export const COLLEGES_UPDATED_EVENT = "collegesach:colleges-updated";

interface StoredCollegeOverrides {
  version: 1;
  upserts: College[];
  deletedSlugs: string[];
}

function readOverrides(): StoredCollegeOverrides {
  if (typeof window === "undefined") {
    return { version: 1, upserts: [], deletedSlugs: [] };
  }

  try {
    const raw = window.localStorage.getItem(COLLEGES_STORAGE_KEY);
    if (!raw) {
      return { version: 1, upserts: [], deletedSlugs: [] };
    }

    const parsed = JSON.parse(raw);

    // Support direct College[] array format if imported/stored directly
    if (Array.isArray(parsed)) {
      return {
        version: 1,
        upserts: parsed as College[],
        deletedSlugs: SAMPLE_COLLEGES.map((c) => c.slug).filter(
          (slug) => !(parsed as College[]).some((p) => p.slug === slug)
        ),
      };
    }

    if (parsed && typeof parsed === "object") {
      return {
        version: 1,
        upserts: Array.isArray(parsed.upserts) ? (parsed.upserts as College[]) : [],
        deletedSlugs: Array.isArray(parsed.deletedSlugs)
          ? (parsed.deletedSlugs as string[])
          : [],
      };
    }
  } catch {
    // Fall back to default sample data on malformed JSON
  }

  return { version: 1, upserts: [], deletedSlugs: [] };
}

function writeOverrides(overrides: StoredCollegeOverrides): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(COLLEGES_STORAGE_KEY, JSON.stringify(overrides));
  window.dispatchEvent(new CustomEvent(COLLEGES_UPDATED_EVENT));
}

export function getAllColleges(): College[] {
  if (typeof window === "undefined") {
    return SAMPLE_COLLEGES;
  }

  const { upserts, deletedSlugs } = readOverrides();
  const deletedSet = new Set(deletedSlugs);

  const merged: College[] = SAMPLE_COLLEGES.filter(
    (college) => !deletedSet.has(college.slug)
  ).map((college) => ({ ...college }));

  for (const override of upserts) {
    if (deletedSet.has(override.slug)) continue;
    const existingIdx = merged.findIndex(
      (item) => item.id === override.id || item.slug === override.slug
    );
    if (existingIdx >= 0) {
      merged[existingIdx] = override;
    } else {
      merged.push(override);
    }
  }

  return merged;
}

export function getCollegeBySlug(slug: string): College | null {
  const colleges = getAllColleges();
  return colleges.find((college) => college.slug === slug) ?? null;
}

export function upsertCollege(college: College): College[] {
  const overrides = readOverrides();
  const nextDeleted = overrides.deletedSlugs.filter((s) => s !== college.slug);
  const existingIdx = overrides.upserts.findIndex(
    (item) => item.id === college.id || item.slug === college.slug
  );

  const nextUpserts = [...overrides.upserts];
  if (existingIdx >= 0) {
    nextUpserts[existingIdx] = college;
  } else {
    nextUpserts.push(college);
  }

  writeOverrides({
    version: 1,
    upserts: nextUpserts,
    deletedSlugs: nextDeleted,
  });

  return getAllColleges();
}

export function deleteCollege(slug: string): College[] {
  const overrides = readOverrides();
  const nextUpserts = overrides.upserts.filter((item) => item.slug !== slug);
  const isDefaultCollege = SAMPLE_COLLEGES.some((item) => item.slug === slug);

  const nextDeleted = isDefaultCollege
    ? Array.from(new Set([...overrides.deletedSlugs, slug]))
    : overrides.deletedSlugs;

  writeOverrides({
    version: 1,
    upserts: nextUpserts,
    deletedSlugs: nextDeleted,
  });

  return getAllColleges();
}

export function resetToDefaultSampleData(): College[] {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(COLLEGES_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(COLLEGES_UPDATED_EVENT));
  }
  return SAMPLE_COLLEGES;
}

export function exportCollegesAsJSON(): string {
  return JSON.stringify(getAllColleges(), null, 2);
}

export function slugifyCollegeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\[sample\]/g, "sample")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
