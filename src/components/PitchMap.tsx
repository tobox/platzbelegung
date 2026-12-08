"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Map as LMap, Polygon } from "leaflet";
import { type Pitch } from "@/lib/pitches";

const COLORS = { Kunstrasen: "#15803d", Rasen: "#65a30d", Halle: "#2563eb" } as const;

const center = (pts: [number, number][]): [number, number] => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
];

export function routeLinks(p: Pitch) {
  const [lat, lon] = center(p.outline);
  const q = encodeURIComponent(p.address);
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${q}`,
    apple: `https://maps.apple.com/?daddr=${q}`,
    osm: `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lon.toFixed(5)}#map=18/${lat.toFixed(5)}/${lon.toFixed(5)}`,
    pin: `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lon.toFixed(6)}`,
  };
}

export function PitchMap({ items: PITCHES, pagePath, zoomButtons = true }: { items: Pitch[]; pagePath: string; zoomButtons?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const shapes = useRef(new Map<string, Polygon[]>());
  const [sel, setSel] = useState<Pitch | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let disposed = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (disposed || !box.current || map.current) return;
      const m = L.map(box.current, { zoomControl: true, attributionControl: true, tap: true } as L.MapOptions);
      map.current = m;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        className: "pitch-tiles",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende',
      }).addTo(m);

      for (const p of PITCHES) {
        const color = COLORS[p.surface];
        const select = () => {
          setSel(p);
          history.replaceState(null, "", `#${p.key}`);
          highlight(p.key);
        };
        const parts: Polygon[] = [];
        const outline = L.polygon(p.outline, { color: "#ffffff", weight: 2, fillColor: color, fillOpacity: 0.75 }).addTo(m);
        outline.on("click", select);
        parts.push(outline);
        if (p.halves) {
          p.halves.forEach((h, i) => {
            const poly = L.polygon(h, { color: "#ffffff", weight: 1.5, dashArray: "4 3", fill: true, fillOpacity: 0 }).addTo(m);
            poly.on("click", select);
            poly.bindTooltip(String(i + 1), { permanent: true, direction: "center", className: "pitch-half" });
            parts.push(poly);
          });
        }
        // Beschriftung gehört zum Umriss und ist mit antippbar (wichtig bei kleinen Hallen)
        outline.bindTooltip(p.short, { permanent: true, direction: "center", className: "pitch-label", interactive: true });
        shapes.current.set(p.key, parts);
      }
      // Beschriftungen erst ab passender Zoomstufe, damit nichts überlappt
      const toggleLabels = () => box.current?.classList.toggle("pitch-zoomed-out", m.getZoom() < 16);
      m.on("zoomend", toggleLabels);

      const initial = PITCHES.find((p) => p.key === location.hash.slice(1));
      if (initial) {
        m.fitBounds(L.latLngBounds(initial.outline).pad(1.5));
        setSel(initial);
        highlight(initial.key);
      } else m.fitBounds(L.latLngBounds(PITCHES.flatMap((p) => p.outline)).pad(0.1));
      toggleLabels();
    })();
    return () => {
      disposed = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Karte wird einmalig aufgebaut
  }, []);

  function highlight(key: string) {
    for (const [k, parts] of shapes.current) parts[0].setStyle({ color: k === key ? "#cc0001" : "#ffffff", weight: k === key ? 4 : 2 });
  }

  async function zoomTo(venue: Pitch["venue"]) {
    const L = (await import("leaflet")).default;
    map.current?.flyToBounds(L.latLngBounds(PITCHES.filter((p) => p.venue === venue).flatMap((p) => p.outline)).pad(0.15), { duration: 0.6 });
  }

  async function share(p: Pitch) {
    const links = routeLinks(p);
    const url = `${location.origin}${pagePath}#${p.key}`;
    const text = `${p.name}${p.dfb ? ` (DFBnet: ${p.dfb})` : ""}\n${p.address}\nRoute: ${links.google}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: p.name, text, url });
        return;
      }
    } catch {
      return; // abgebrochen
    }
    await navigator.clipboard?.writeText(`${text}\nKarte: ${url}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {zoomButtons && (
          <>
            <button className="btn-secondary btn-sm" onClick={() => zoomTo("Weiherhaus")}>Weiherhaus</button>
            <button className="btn-secondary btn-sm" onClick={() => zoomTo("Berliner Ring")}>Berliner Ring</button>
            <span className="ml-auto flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1"><span className="size-3 rounded-sm" style={{ background: COLORS.Kunstrasen }} /> Kunstrasen</span>
              <span className="inline-flex items-center gap-1"><span className="size-3 rounded-sm" style={{ background: COLORS.Rasen }} /> Rasen</span>
              <span>1 = Nord-, 2 = Südhälfte</span>
            </span>
          </>
        )}
      </div>
      <div className="relative isolate z-0 overflow-hidden rounded-lg border border-slate-200">
        <div ref={box} className="h-[65vh] min-h-80 w-full bg-slate-100" />
        {sel && (
          <div className="absolute inset-x-2 bottom-2 z-[1000] rounded-lg border border-slate-200 bg-white p-4 shadow-xl sm:inset-x-auto sm:right-3 sm:bottom-3 sm:w-96">
            <button className="absolute top-2 right-3 text-xl leading-none text-slate-400 hover:text-slate-700" aria-label="Schließen" onClick={() => { setSel(null); highlight(""); history.replaceState(null, "", location.pathname); }}>×</button>
            <div className="flex items-center gap-2">
              <span className="rounded bg-brand-700 px-1.5 py-0.5 text-xs font-bold text-white">{sel.short}</span>
              <h2 className="font-semibold">{sel.name}</h2>
            </div>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-slate-500">Adresse</dt><dd>{sel.address}</dd>
              {sel.surface !== "Halle" && <><dt className="text-slate-500">DFBnet</dt><dd>{sel.dfb ?? <span className="text-slate-400">– (keine offizielle Spielstätte)</span>}</dd></>}
              {sel.size && <><dt className="text-slate-500">{sel.surface === "Halle" ? "Größe" : "Platz"}</dt><dd>{sel.surface}, {sel.sizeMeasured ? (sel.surface === "Halle" ? "" : "Spielfeld ") : "ca. "}{Math.max(...sel.size)} × {Math.min(...sel.size)} m{sel.halves ? ` · Hälfte ${sel.halvesText ?? "1 Nord, 2 Süd"}` : ""}</dd></>}
            </dl>
            <div className="mt-3 flex flex-wrap gap-2">
              <a className="btn btn-sm" href={routeLinks(sel).google} data-umami-event="Route Google" data-umami-event-ort={sel.name} target="_blank" rel="noopener noreferrer">Route (Google)</a>
              <a className="btn-secondary btn-sm" href={routeLinks(sel).apple} data-umami-event="Route Apple" data-umami-event-ort={sel.name} target="_blank" rel="noopener noreferrer">Apple Karten</a>
              <button className="btn-secondary btn-sm" onClick={() => share(sel)} data-umami-event="Ort teilen" data-umami-event-ort={sel.name}>{copied ? "✓ Kopiert" : "Teilen"}</button>
            </div>
          </div>
        )}
      </div>
      <p className="text-xs text-slate-500">{zoomButtons ? "Auf einen Platz tippen für Adresse, DFBnet-Namen und Route. Jeder Platz hat" : "Auf eine Halle tippen für Adresse und Route. Jede Halle hat"} einen eigenen Link zum Teilen.</p>
    </div>
  );
}
