import { WeekView } from "@/components/WeekView";
import { getCurrentUser } from "@/lib/auth";
import type { SP } from "@/lib/searchParams";

export const metadata = { title: "Hallen (Winter)" };

const HAUSMEISTER = [
  ["Goetheschule", "Herr Reinhardt", "7706315"],
  ["Hemsbergschule", "Herr Brendle", "01523 3710373"],
  ["Schillerschule", "Herr Hoffmann", "0160 7487525"],
] as const;

export default async function HallenPage({ searchParams }: { searchParams: SP }) {
  const user = await getCurrentUser();
  return (
    <div className="space-y-3">
      <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
        <strong>Hallenzeiten 1. November bis 31. März.</strong> Bitte die zugewiesene Hallenzeit nutzen – das wird von den Hausmeistern
        kontrolliert. Wird eine Zeit an einem Samstag nicht genutzt, untereinander abstimmen und dem Hausmeister Bescheid geben.
      </div>
      <WeekView searchParams={searchParams} mode="hallen" />
      {user && (
        <section className="card p-4 text-sm">
          <h2 className="mb-2 font-semibold">Hausmeister</h2>
          <ul className="space-y-1">
            {HAUSMEISTER.map(([halle, name, tel]) => (
              <li key={halle} className="flex flex-wrap gap-x-3">
                <span className="w-36 text-slate-500">{halle}</span>
                <span>{name}</span>
                <a className="text-brand-700 underline" href={`tel:${tel.startsWith("0") ? tel.replace(/\s/g, "") : `06251${tel}`}`}>{tel.startsWith("0") ? tel : `06251 ${tel}`}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
