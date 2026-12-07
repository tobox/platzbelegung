import { WeekView } from "@/components/WeekView";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { canManageHalls } from "@/lib/permissions";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { fields, trainingSlots } from "@/db/schema";
import type { SP } from "@/lib/searchParams";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "Hallen (Winter)", description: pageDescription("/hallen") };

const HAUSMEISTER = [
  ["Goetheschule", "Herr Reinhardt", "7706315"],
  ["Hemsbergschule", "Herr Brendle", "01523 3710373"],
  ["Schillerschule", "Herr Hoffmann", "0160 7487525"],
] as const;

export default async function HallenPage({ searchParams }: { searchParams: SP }) {
  const user = await getCurrentUser();
  // Hausmeister-Nummern nur für Trainer, deren Teams in der jeweiligen Halle trainieren (Admins sehen alle)
  const myHalls = new Set(
    user?.role === "ADMIN"
      ? HAUSMEISTER.map(([h]) => h)
      : user?.teamIds.length
        ? db
            .select({ name: fields.name })
            .from(trainingSlots)
            .innerJoin(fields, eq(fields.id, trainingSlots.fieldId))
            .where(inArray(trainingSlots.teamId, user.teamIds))
            .all()
            .map((r) => r.name)
        : [],
  );
  const contacts = HAUSMEISTER.filter(([h]) => myHalls.has(h));
  return (
    <div className="space-y-3">
      <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
        <strong>Hallenzeiten 1. November bis 31. März.</strong> Bitte die zugewiesene Hallenzeit nutzen – das wird von den Hausmeistern
        kontrolliert. Wird eine Zeit an einem Samstag nicht genutzt, untereinander abstimmen und dem Hausmeister Bescheid geben.
        {canManageHalls(user) && (
          <Link href="/hallen/wochenplan" className="btn-secondary btn-sm ml-2">Hallenzeiten bearbeiten</Link>
        )}
      </div>
      <WeekView searchParams={searchParams} mode="hallen" />
      {contacts.length > 0 && (
        <section className="card p-4 text-sm">
          <h2 className="mb-2 font-semibold">Hausmeister deiner Halle{contacts.length > 1 ? "n" : ""}</h2>
          <ul className="space-y-1">
            {contacts.map(([halle, name, tel]) => (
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
