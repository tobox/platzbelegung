/** Hilfen für strukturierte Daten (schema.org, JSON-LD) */
import { HALLS } from "./halls";
import { PITCHES, type Pitch } from "./pitches";
import { SITE_URL } from "./site";

export function postalAddress(address: string) {
  const m = address.match(/^(.*),\s*(\d{5})\s+(.+)$/);
  return m
    ? { "@type": "PostalAddress", streetAddress: m[1], postalCode: m[2], addressLocality: m[3], addressCountry: "DE" }
    : { "@type": "PostalAddress", streetAddress: address, addressCountry: "DE" };
}

const centroid = (outline: [number, number][]) => ({
  "@type": "GeoCoordinates",
  latitude: +(outline.reduce((s, p) => s + p[0], 0) / outline.length).toFixed(6),
  longitude: +(outline.reduce((s, p) => s + p[1], 0) / outline.length).toFixed(6),
});

export function placeLd(p: Pitch) {
  return {
    "@type": "SportsActivityLocation",
    name: p.name,
    address: postalAddress(p.address),
    ...(p.outline?.length ? { geo: centroid(p.outline) } : {}),
  };
}

export const placesLd = (items: Pitch[], name: string) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name,
  itemListElement: items.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: placeLd(p) })),
});

/** Platz/Halle zu einem Feldnamen aus der Datenbank */
export const placeByFieldName = (field: string | undefined) => (field ? [...PITCHES, ...HALLS].find((p) => p.field === field) : undefined);

/** Zeitzonenversatz Europe/Berlin an einem Datum, z. B. "+01:00" */
export function berlinOffset(date: string) {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Berlin", timeZoneName: "shortOffset" })
    .formatToParts(new Date(`${date}T12:00:00Z`))
    .find((p) => p.type === "timeZoneName")?.value; // "GMT+1" / "GMT+2"
  const h = Number(name?.replace("GMT", "") || 1);
  return `${h < 0 ? "-" : "+"}${String(Math.abs(h)).padStart(2, "0")}:00`;
}

export const pageUrl = (path: string) => `${SITE_URL}${path}`;
