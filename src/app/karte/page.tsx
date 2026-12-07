import { PageHeader } from "@/components/ui";
import { PitchMap } from "@/components/PitchMap";
import { PITCHES } from "@/lib/pitches";
import { pageDescription } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { placesLd } from "@/lib/structuredData";

export const metadata = { title: "Plätze & Anfahrt", description: pageDescription("/karte") };

export default function KartePage() {
  return (
    <div className="space-y-3">
      <PageHeader title="Plätze & Anfahrt" subtitle="Weiherhaus und Berliner Ring" />
      <PitchMap items={PITCHES} pagePath="/karte" />
      <JsonLd data={placesLd(PITCHES, "Sportplätze in Bensheim")} />
    </div>
  );
}
