import type { MetadataRoute } from "next";
import { db } from "@/db";
import { teams } from "@/db/schema";
import { PUBLIC_PAGES, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const daily = new Set(["/", "/heute", "/hallen", "/spiele"]);
  return [
    ...PUBLIC_PAGES.map((p) => ({
      url: `${SITE_URL}${p.path}`,
      changeFrequency: daily.has(p.path) ? ("daily" as const) : ("weekly" as const),
      priority: p.path === "/" ? 1 : daily.has(p.path) || p.path === "/teams" ? 0.8 : 0.5,
    })),
    ...db
      .select({ id: teams.id })
      .from(teams)
      .all()
      .map((t) => ({ url: `${SITE_URL}/teams/${t.id}`, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
