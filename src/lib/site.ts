/** Öffentliche Adresse der Seite (für Sitemap, robots.txt, Vorschaubilder und strukturierte Daten) */
export const SITE_URL = (process.env.SITE_URL ?? "https://fussball-bensheim.de").replace(/\/$/, "");
export const SITE_NAME = "Fußball in Bensheim";
export const SITE_DESCRIPTION =
  "Trainingszeiten, Platz- und Hallenbelegung, Spiele und Teams im Bensheimer Fußball – JFV Bensheim/Auerbach, TSV Auerbach, FC 07 Bensheim, FC Italia, FSG Bensheim.";

/** Öffentliche Seiten (für Sitemap und llms.txt) */
export const PUBLIC_PAGES: { path: string; title: string; description: string }[] = [
  { path: "/", title: "Platzbelegung", description: "Wochenansicht der Plätze Weiherhaus und Berliner Ring: Trainings, Spiele und freie Zeiten." },
  { path: "/heute", title: "Heute", description: "Alle Trainings und Spiele des heutigen Tages auf einen Blick." },
  { path: "/hallen", title: "Hallen (Winter)", description: "Hallenzeiten von November bis März in GGEW-Halle, Schiller-, Goethe- und Hemsbergschule." },
  { path: "/spiele", title: "Spiele", description: "Heimspiele der nächsten Wochen und Ergebnisse (Quelle: fussball.de)." },
  { path: "/teams", title: "Teams", description: "Alle Mannschaften mit Trainingszeiten, Trainern und Spielen." },
  { path: "/kreistrophy", title: "Kreistrophy E-Jugend", description: "Gruppen und Spieltage der Kreistrophy der E-Jugend mit Auf- und Abstieg." },
  { path: "/karte", title: "Plätze & Anfahrt", description: "Lageplan und Anfahrt zu den Sportplätzen Weiherhaus und Berliner Ring in Bensheim." },
  { path: "/hallen-karte", title: "Hallen & Anfahrt", description: "Lage und Anfahrt der Sporthallen in Bensheim." },
  { path: "/neue-spieler", title: "Neue Spieler / Spielerwechsel", description: "Wie Kinder und Jugendliche mit dem Fußball anfangen oder den Verein wechseln." },
  { path: "/kooperationen", title: "Kooperationen", description: "Partner und Kooperationen, z. B. Fußballcamps des SV Darmstadt 98." },
  { path: "/funktionen", title: "So funktioniert's", description: "Erklärung der Funktionen dieser Seite." },
  { path: "/app", title: "App", description: "Die Seite als App auf dem Handy installieren." },
  { path: "/feedback", title: "Feedback", description: "Fehler melden und Wünsche äußern." },
  { path: "/impressum", title: "Impressum", description: "Impressum." },
  { path: "/datenschutz", title: "Datenschutz", description: "Datenschutzerklärung." },
];

export const pageDescription = (path: string) => PUBLIC_PAGES.find((p) => p.path === path)?.description;
