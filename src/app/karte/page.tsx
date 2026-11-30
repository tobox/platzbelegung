import { PageHeader } from "@/components/ui";
import { PitchMap } from "@/components/PitchMap";
import { PITCHES } from "@/lib/pitches";

export const metadata = { title: "Plätze & Anfahrt" };

export default function KartePage() {
  return (
    <div className="space-y-3">
      <PageHeader title="Plätze & Anfahrt" subtitle="Weiherhaus und Berliner Ring" />
      <PitchMap items={PITCHES} pagePath="/karte" />
    </div>
  );
}
