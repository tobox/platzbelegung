import { parseClubMatchplanResponse, type ParsedMatch } from "./parse";
import { decodeScore, fontUrl, glyphMapFromFont, type GlyphMap } from "./score";

const BASE = "https://www.fussball.de/ajax.club.matchplan/-/id";
const PAGE_SIZE = 30;
const MAX_PAGES = 20;

export function matchplanUrl(clubId: string, from: string, to: string, offset: number) {
  return (
    `${BASE}/${clubId}/mime-type/JSON/mode/PAGE/show-filter/false/max/${PAGE_SIZE}` +
    `/datum-von/${from}/datum-bis/${to}/show-venues/checked/offset/${offset}`
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; Platzbelegung/1.0)",
        Accept: "application/json, text/javascript, */*",
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} bei ${url}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

const fontCache = new Map<string, GlyphMap>();

async function glyphMap(key: string): Promise<GlyphMap> {
  let map = fontCache.get(key);
  if (!map) {
    const res = await fetch(fontUrl(key), { headers: { "User-Agent": "Mozilla/5.0 (compatible; Platzbelegung/1.0)" } });
    if (!res.ok) throw new Error(`HTTP ${res.status} beim Laden der Ergebnis-Schrift`);
    map = glyphMapFromFont(await res.arrayBuffer());
    if (fontCache.size > 50) fontCache.clear();
    fontCache.set(key, map);
  }
  return map;
}

/** Entschlüsselt die Ergebnisse (Fehler beim Schriftabruf lassen das Ergebnis leer). */
export async function decodeScores(list: ParsedMatch[]): Promise<void> {
  for (const m of list) {
    if (!m.rawScore) continue;
    try {
      const map = await glyphMap(m.rawScore.key);
      m.homeScore = decodeScore(m.rawScore.home, map);
      m.awayScore = decodeScore(m.rawScore.away, map);
      if (m.homeScore == null || m.awayScore == null) m.homeScore = m.awayScore = null;
    } catch {
      /* Ergebnis bleibt leer */
    }
  }
}

/** Lädt alle Spiele eines Vereins im Zeitraum (paginiert in 30er-Schritten). */
export async function fetchClubMatches(
  clubId: string,
  from: string,
  to: string,
  opts: { delayMs?: number } = {},
): Promise<ParsedMatch[]> {
  const all = new Map<string, ParsedMatch>();
  for (let page = 0; page < MAX_PAGES; page++) {
    const body = await get(matchplanUrl(clubId, from, to, page * PAGE_SIZE));
    const { matches, rowCount } = parseClubMatchplanResponse(body);
    await decodeScores(matches);
    for (const m of matches) {
      const prev = all.get(m.matchNumber);
      if (!prev || (!prev.venueText && m.venueText) || (prev.homeScore == null && m.homeScore != null)) all.set(m.matchNumber, m);
    }
    if (rowCount < PAGE_SIZE) break;
    await sleep(opts.delayMs ?? 800);
  }
  return [...all.values()];
}
