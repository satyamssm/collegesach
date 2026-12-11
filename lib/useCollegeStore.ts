"use client";

import { useEffect, useState } from "react";
import { College } from "@/data/colleges";
import {
  COLLEGES_STORAGE_KEY,
  COLLEGES_UPDATED_EVENT,
  getAllColleges,
  getCollegeBySlug,
} from "./collegeStore";

export function useColleges(initialColleges: College[]): College[] {
  const [colleges, setColleges] = useState<College[]>(initialColleges);

  useEffect(() => {
    const sync = () => {
      setColleges(getAllColleges());
    };

    sync();

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === COLLEGES_STORAGE_KEY) {
        sync();
      }
    };

    window.addEventListener(COLLEGES_UPDATED_EVENT, sync);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(COLLEGES_UPDATED_EVENT, sync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return colleges;
}

export function useCollegeBySlug(
  slug: string,
  initialCollege: College | null
): { college: College | null; hydrated: boolean } {
  const [college, setCollege] = useState<College | null>(initialCollege);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => {
      setCollege(getCollegeBySlug(slug));
      setHydrated(true);
    };

    sync();

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === COLLEGES_STORAGE_KEY) {
        sync();
      }
    };

    window.addEventListener(COLLEGES_UPDATED_EVENT, sync);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(COLLEGES_UPDATED_EVENT, sync);
      window.removeEventListener("storage", handleStorage);
    };
  }, [slug]);

  return { college, hydrated };
}
