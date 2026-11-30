import { PageHeader } from "@/components/ui";
import { SCHOOL_HOLIDAYS_HE } from "@/lib/calendar";
import { formatDate, today } from "@/lib/time";

export const metadata = { title: "GGEW-Halle Weihnachtsferien" };

export default function WeihnachtenPage() {
  const ferien = SCHOOL_HOLIDAYS_HE.find((h) => h.name === "Weihnachtsferien" && h.to >= today());
  const d = (s: string) => formatDate(s, { weekday: "short", year: "numeric" });
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title="GGEW-Halle in den Weihnachtsferien"
        subtitle={ferien ? `Sonderbelegung ${d(ferien.from)} – ${d(ferien.to)}` : "Sonderbelegung in den Weihnachtsferien"}
      />
      <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-900">
        <div className="mb-1 font-semibold">⏳ Belegung noch nicht final</div>
        Der Hallenplan für die Weihnachtsferien wird noch von <strong>Christian Marx</strong> bearbeitet. Sobald er feststeht, erscheint
        er hier.
      </div>
      <p className="text-sm text-slate-600">
        Bis dahin gelten die normalen Hallenzeiten unter <a href="/hallen" className="text-brand-700 underline">Belegungen → Hallen (Winter)</a>.
      </p>
    </div>
  );
}
