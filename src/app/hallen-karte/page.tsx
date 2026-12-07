import { PageHeader } from "@/components/ui";
import { PitchMap } from "@/components/PitchMap";
import { HALLS } from "@/lib/halls";
import { pageDescription } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { placesLd } from "@/lib/structuredData";

export const metadata = { title: "Hallen & Anfahrt", description: pageDescription("/hallen-karte") };

export default function HallenKartePage() {
  return (
    <div className="space-y-3">
      <PageHeader title="Hallen & Anfahrt" subtitle="Sporthallen für das Wintertraining" />
      <PitchMap items={HALLS} pagePath="/hallen-karte" zoomButtons={false} />
      <JsonLd data={placesLd(HALLS, "Sporthallen in Bensheim")} />
    </div>
  );
}
