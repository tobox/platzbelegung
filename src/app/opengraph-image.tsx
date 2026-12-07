import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

/** Vorschaubild beim Teilen von Links (WhatsApp, Signal, Facebook …) */
export const alt = `${SITE_NAME} – Trainingszeiten, Platzbelegung und Spiele`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const dataUrl = (file: string) => `data:image/png;base64,${fs.readFileSync(path.join(process.cwd(), "public", file)).toString("base64")}`;

export default function OpenGraphImage() {
  const logos = ["logos/jfv.png", "logo-tsv-auerbach.png", "logos/fc07.png", "logos/italia.png", "logos/fsg.png"];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "white", borderTop: "24px solid #cc0001" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 80px" }}>
          <div style={{ fontSize: 84, fontWeight: 800, color: "#cc0001", textTransform: "uppercase", letterSpacing: -2 }}>{SITE_NAME}</div>
          <div style={{ fontSize: 34, color: "#334155", marginTop: 16 }}>Trainingszeiten · Platz- und Hallenbelegung · Spiele · Teams</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 48, padding: "0 80px 60px" }}>
          {logos.map((l) => (
            <img key={l} src={dataUrl(l)} width={110} height={110} style={{ objectFit: "contain" }} alt="" />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
