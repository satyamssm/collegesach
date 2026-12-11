import type { MetadataRoute } from "next";
import { SAMPLE_COLLEGES } from "@/data/colleges";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://collegesach.in";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/colleges`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/compare`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/calculator`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/privacy`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  const collegeRoutes: MetadataRoute.Sitemap = SAMPLE_COLLEGES.map(
    (college) => ({
      url: `${SITE_URL}/colleges/${college.slug}`,
      lastModified: new Date(college.lastVerifiedDate),
      changeFrequency: "monthly",
      priority: 0.7,
    })
  );

  return [...staticRoutes, ...collegeRoutes];
}
