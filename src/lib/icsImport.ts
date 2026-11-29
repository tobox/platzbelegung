/** Einfacher ICS-Parser für den einmaligen Import aus kalender.digital. */
import { addDays, TZ } from "./time";

export interface IcsEvent { uid: string; summary: string; description: string; start: string; end: string }

function unfold(text: string): string[] {
  return text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

const unescape = (s: string) => s.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();

/** UTC-Zeitstempel (20261023T173000Z) bzw. lokale Angabe in „YYYY-MM-DDTHH:MM“ (Europe/Berlin) umwandeln. */
function toLocal(value: string): string {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (!m) throw new Error(`Unbekanntes Datum: ${value}`);
  const [, y, mo, d, h, mi, , z] = m;
  if (!z) return `${y}-${mo}-${d}T${h}:${mi}`;
  const date = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi));
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(date)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

const dateOnly = (v: string) => `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`;

export function parseIcs(text: string): IcsEvent[] {
  const out: IcsEvent[] = [];
  let cur: Record<string, { params: string; value: string }> | null = null;
  for (const line of unfold(text)) {
    if (line === "BEGIN:VEVENT") cur = {};
    else if (line === "END:VEVENT" && cur) {
      const s = cur.DTSTART, e = cur.DTEND;
      if (s) {
        const allDay = /VALUE=DATE/.test(s.params) || /^\d{8}$/.test(s.value);
        // Ganztägig: DTEND ist exklusiv → bis 23:59 des Vortags
        const start = allDay ? `${dateOnly(s.value)}T00:00` : toLocal(s.value);
        const end = allDay
          ? `${addDays(e ? dateOnly(e.value) : addDays(dateOnly(s.value), 1), -1)}T23:59`
          : e ? toLocal(e.value) : start;
        out.push({ uid: cur.UID?.value ?? "", summary: unescape(cur.SUMMARY?.value ?? ""), description: unescape(cur.DESCRIPTION?.value ?? ""), start, end });
      }
      cur = null;
    } else if (cur) {
      const i = line.indexOf(":");
      if (i < 0) continue;
      const [name, ...params] = line.slice(0, i).split(";");
      cur[name.toUpperCase()] = { params: params.join(";"), value: line.slice(i + 1) };
    }
  }
  return out;
}
