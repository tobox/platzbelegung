import { PageHeader } from "@/components/ui";
import { PitchMap } from "@/components/PitchMap";
import { HALLS } from "@/lib/halls";

export const metadata = { title: "Hallen & Anfahrt" };

export default function HallenKartePage() {
  return (
    <div className="space-y-3">
      <PageHeader title="Hallen & Anfahrt" subtitle="Sporthallen für das Wintertraining" />
      <PitchMap items={HALLS} pagePath="/hallen-karte" zoomButtons={false} />
    </div>
  );
}
