import { parseClubMatchplanResponse, type ParsedMatch } from "./parse";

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
    for (const m of matches) {
      const prev = all.get(m.matchNumber);
      if (!prev || (!prev.venueText && m.venueText)) all.set(m.matchNumber, m);
    }
    if (rowCount < PAGE_SIZE) break;
    await sleep(opts.delayMs ?? 800);
  }
  return [...all.values()];
}
