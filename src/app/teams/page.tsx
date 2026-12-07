/* eslint-disable @next/next/no-img-element -- Bilder werden beim Hochladen bereits verkleinert */
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { getCurrentSeason, getMasterData } from "@/lib/data";
import { getTeamPhotos, photoUrl } from "@/lib/teamPhotos";
import { today } from "@/lib/time";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "Teams", description: pageDescription("/teams") };

export default function TeamsPage() {
  const { clubs, teams } = getMasterData();
  const photos = getTeamPhotos(teams.map((t) => t.id), getCurrentSeason(today())?.id);
  return (
    <div>
      <PageHeader title="Teams" subtitle="Trainingszeiten und Spiele je Mannschaft" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {clubs.map((c) => {
          const list = teams.filter((t) => t.clubId === c.id && !t.name.startsWith("Spielbetrieb") && t.name !== "Fremdbelegung");
          if (!list.length) return null;
          return (
            <section key={c.id} className="card">
              <h2 className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 text-sm font-semibold">
                <span className="size-3 rounded-full" style={{ background: c.color }} />
                {c.name}
              </h2>
              {list.some((t) => photos.has(t.id)) && (
                <ul className="grid grid-cols-2 gap-2 px-3 pt-3">
                  {list.filter((t) => photos.has(t.id)).map((t) => (
                    <li key={t.id}>
                      <Link href={`/teams/${t.id}`} className="group block overflow-hidden rounded-md border border-slate-200 hover:border-slate-400">
                        <img src={photoUrl(photos.get(t.id)!.file, true)} alt={`Teamfoto ${t.name}`} loading="lazy" className="aspect-[4/3] w-full bg-slate-100 object-cover" />
                        <span className="block truncate px-2 py-1 text-xs font-medium group-hover:bg-slate-50">{t.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <ul className="flex flex-wrap gap-1.5 p-3">
                {list.map((t) => (
                  <li key={t.id}>
                    <Link href={`/teams/${t.id}`} className="inline-block rounded-md border border-slate-200 px-2 py-1 text-sm hover:border-slate-400 hover:bg-slate-50">
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
