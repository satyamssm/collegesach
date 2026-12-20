import type { MetadataRoute } from "next";
import { fetchAllColleges } from "@/lib/collegeStore";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://collegesach.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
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

  const colleges = await fetchAllColleges();
  const collegeRoutes: MetadataRoute.Sitemap = colleges.map((college) => {
    const parsedTime = Date.parse(college.lastVerifiedDate);
    return {
      url: `${SITE_URL}/colleges/${college.slug}`,
      ...(Number.isNaN(parsedTime)
        ? {}
        : { lastModified: new Date(parsedTime) }),
      changeFrequency: "monthly",
      priority: 0.7,
    };
  });

  return [...staticRoutes, ...collegeRoutes];
}
