import * as cheerio from "cheerio";

/** Ein Spiel, wie es aus dem Vereinsspielplan von fussball.de gelesen wird. */
export interface ParsedMatch {
  /** z. B. "ME 349830092" (Meisterschaft), "HM …" (Hallen), "TU …" (Turnier) */
  matchNumber: string;
  /** fussball.de-interne Spiel-ID aus dem Link, falls vorhanden */
  matchId: string | null;
  /** Link zum Spiel auf fussball.de */
  url: string | null;
  date: string; // YYYY-MM-DD
  /** HH:MM oder null, wenn noch keine Anstoßzeit veröffentlicht ist */
  kickoffTime: string | null;
  ageGroup: string | null;
  competition: string | null;
  homeTeamName: string;
  awayTeamName: string;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeClubId: string | null;
  awayClubId: string | null;
  venueText: string | null;
  /** Hinweis von fussball.de, z. B. "verlegt", "abgesetzt" */
  note: string | null;
  cancelled: boolean;
  /** Ursprünglicher Termin, falls das Spiel verlegt wurde */
  originalDate: string | null;
  /** Ergebnis, verschleiert (Zeichen + Schlüssel der Schriftart) */
  rawScore: { key: string; home: string; away: string } | null;
  homeScore: number | null;
  awayScore: number | null;
}

export interface ParseResult {
  matches: ParsedMatch[];
  /** Hinweis "vorläufige Spiele, noch nicht freigegeben" */
  preliminary: boolean;
  /** Anzahl Spiel-Zeilen in der Antwort (auch übersprungene, z. B. spielfrei) – für die Paginierung */
  rowCount: number;
}

const clean = (s: string | undefined | null) =>
  (s ?? "")
    .replace(/[​-‍﻿]/g, "")
    .replace(/\s+/g, " ")
    .trim();

function germanDate(d: string): string | null {
  const m = d.match(/(\d{2})\.(\d{2})\.(\d{2,4})/);
  if (!m) return null;
  const year = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${year}-${m[2]}-${m[1]}`;
}

function teamIdFromHref(href: string | undefined): string | null {
  return href?.match(/team-id\/([A-Z0-9]+)/)?.[1] ?? null;
}

function clubIdFromLogo(src: string | undefined): string | null {
  return src?.match(/getLogo\/format\/\d+\/id\/([A-Z0-9]+)/)?.[1] ?? null;
}

/**
 * Parst das HTML aus `ajax.club.matchplan` (Feld `html` der JSON-Antwort).
 *
 * Aufbau je Spiel:
 *   tr.row-headline      "Samstag, 28.11.2026 - 13:00 Uhr | C-Junioren | Hessenliga"
 *   tr.row-competition   Uhrzeit, Wettbewerb, "ME | 349830092"
 *   tr                   Heim : Gast, Ergebnis/Hinweis
 *   tr.row-venue         Spielort (optional)
 */
export function parseClubMatchplan(html: string): ParseResult {
  const $ = cheerio.load(html);
  const preliminary = $(".hint-pre-publish").length > 0;
  const matches: ParsedMatch[] = [];
  let rowCount = 0;

  let current: Partial<ParsedMatch> | null = null;
  let skip = false;

  const byNumber = new Map<string, ParsedMatch>();
  const flush = () => {
    if (current && !skip && current.matchNumber && current.date) {
      const defined = Object.fromEntries(
        Object.entries(current).filter(([, v]) => v !== undefined),
      ) as Partial<ParsedMatch>;
      const parsed: ParsedMatch = {
        matchId: null,
        url: null,
        kickoffTime: null,
        ageGroup: null,
        competition: null,
        homeTeamName: "",
        awayTeamName: "",
        homeTeamId: null,
        awayTeamId: null,
        homeClubId: null,
        awayClubId: null,
        venueText: null,
        note: null,
        cancelled: false,
        originalDate: null,
        rawScore: null,
        homeScore: null,
        awayScore: null,
        ...defined,
      } as ParsedMatch;
      // Verlegte Spiele tauchen doppelt auf (alter Termin mit Hinweis, neuer Termin mit Spielort).
      const prev = byNumber.get(parsed.matchNumber);
      if (prev) {
        for (const [k, v] of Object.entries(parsed) as [keyof ParsedMatch, unknown][]) {
          if (v !== null && v !== "" && (prev[k] === null || prev[k] === "")) {
            (prev as unknown as Record<string, unknown>)[k] = v;
          }
        }
      } else {
        byNumber.set(parsed.matchNumber, parsed);
        matches.push(parsed);
      }
    }
    current = null;
    skip = false;
  };

  $("tbody > tr").each((_, el) => {
    const tr = $(el);
    const cls = tr.attr("class") ?? "";

    if (cls.includes("row-headline")) {
      flush();
      rowCount++;
      const text = clean(tr.text());
      // "Samstag, 28.11.2026 - 13:00 Uhr | C-Junioren | Hessenliga"
      const [when, ageGroup, ...rest] = text.split("|").map((s) => s.trim());
      const date = germanDate(when);
      const time = when.match(/(\d{1,2}):(\d{2})\s*Uhr/);
      current = {
        date: date ?? undefined,
        kickoffTime: time ? `${time[1].padStart(2, "0")}:${time[2]}` : null,
        ageGroup: ageGroup || null,
        competition: rest.join(" | ") || null,
      };
      return;
    }
    if (!current) return;

    if (cls.includes("row-competition")) {
      const tds = tr.find("td");
      const numberText = clean(tds.last().text()); // "ME | 349830092"
      const m = numberText.match(/^([A-Z]{2,3})\s*\|\s*(\d+)/);
      if (m) current.matchNumber = `${m[1]} ${m[2]}`;
      if (!current.kickoffTime) {
        const t = clean(tr.find(".column-date").text()).match(/(\d{1,2}):(\d{2})\s*$/);
        if (t) current.kickoffTime = `${t[1].padStart(2, "0")}:${t[2]}`;
      }
      return;
    }

    if (cls.includes("row-venue")) {
      const v = clean(tr.find("td").eq(1).text());
      current.venueText = v || null;
      return;
    }

    // Zeile mit den Mannschaften
    const clubs = tr.find("td.column-club");
    if (clubs.length >= 2) {
      const home = clubs.eq(0);
      const away = clubs.eq(1);
      const homeName = clean(home.find(".club-name").text()) || clean(home.text());
      const awayName = clean(away.find(".club-name").text()) || clean(away.text());
      if (/^spielfrei$/i.test(homeName) || /^spielfrei$/i.test(awayName)) {
        skip = true;
        return;
      }
      current.homeTeamName = homeName;
      current.awayTeamName = awayName;
      current.homeTeamId = teamIdFromHref(home.find("a").attr("href"));
      current.awayTeamId = teamIdFromHref(away.find("a").attr("href"));
      current.homeClubId = clubIdFromLogo(home.find("[data-responsive-image]").attr("data-responsive-image"));
      current.awayClubId = clubIdFromLogo(away.find("[data-responsive-image]").attr("data-responsive-image"));

      const score = tr.find("td.column-score");
      const link = score.find("a").attr("href") ?? tr.find("td.column-detail a").attr("href");
      current.url = link && /^https:\/\/www\.fussball\.de\//.test(link.trim()) ? link.trim() : null;
      current.matchId = link?.match(/\/spiel\/([A-Z0-9]+)\s*$/)?.[1] ?? null;

      const left = score.find(".score-left");
      const right = score.find(".score-right");
      const key = left.attr("data-obfuscation");
      if (left.length && right.length && key) {
        right.find("span").remove();
        current.rawScore = { key, home: clean(left.text()), away: clean(right.text()) };
      }

      const info = clean(score.find(".info-text").text());
      if (info) {
        current.note = info;
        const moved = info.match(/^(\d{2}\.\d{2}\.\d{2,4})\s+(\d{1,2}):(\d{2})$/);
        if (moved) {
          // Spiel wurde verlegt: Neuer Termin steht im Ergebnisfeld
          current.originalDate = current.date ?? null;
          current.date = germanDate(moved[1]) ?? current.date;
          current.kickoffTime = `${moved[2].padStart(2, "0")}:${moved[3]}`;
          current.note = `verlegt auf ${moved[1]} ${moved[2]}:${moved[3]}`;
        } else if (/abgesetzt|absetzung|ausgefallen|annulliert|zurückgezogen/i.test(info)) {
          current.cancelled = true;
        }
      }
    }
  });
  flush();

  return { matches, preliminary, rowCount };
}

/** Parst die komplette JSON-Antwort von fussball.de. */
export function parseClubMatchplanResponse(body: string): ParseResult {
  const json = JSON.parse(body) as { success?: boolean; html?: string };
  if (!json.success || typeof json.html !== "string") {
    throw new Error("Unerwartete Antwort von fussball.de (success=false oder kein html)");
  }
  return parseClubMatchplan(json.html);
}
