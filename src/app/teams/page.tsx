import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { getMasterData } from "@/lib/data";

export const metadata = { title: "Teams" };

export default function TeamsPage() {
  const { clubs, teams } = getMasterData();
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
