"use client";

import { useEffect, useState } from "react";
import { College } from "@/data/colleges";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  COLLEGES_STORAGE_KEY,
  COLLEGES_UPDATED_EVENT,
  fetchAllColleges,
  fetchCollegeBySlug,
  getAllColleges,
  getCollegeBySlug,
} from "./collegeStore";

export function useColleges(initialColleges: College[]): College[] {
  const [colleges, setColleges] = useState<College[]>(initialColleges);

  useEffect(() => {
    let active = true;

    const sync = () => {
      if (isSupabaseConfigured()) {
        void fetchAllColleges().then((remote) => {
          if (active) setColleges(remote);
        });
      } else {
        setColleges(getAllColleges());
      }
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
      active = false;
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
    let active = true;

    const sync = () => {
      if (isSupabaseConfigured()) {
        void fetchCollegeBySlug(slug).then((remote) => {
          if (active) {
            setCollege(remote);
            setHydrated(true);
          }
        });
      } else {
        setCollege(getCollegeBySlug(slug));
        setHydrated(true);
      }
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
      active = false;
      window.removeEventListener(COLLEGES_UPDATED_EVENT, sync);
      window.removeEventListener("storage", handleStorage);
    };
  }, [slug]);

  return { college, hydrated };
}
