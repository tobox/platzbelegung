/** Einlesen eines Google-Kontakte-Exports („Google CSV“) für den Trainer-Import. */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) {
      if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

export interface ContactRow {
  name: string;
  email: string;
  phone: string;
  labels: string[];
  /** aus den Labels erkannter Verein („TSV“, „JFV“) */
  club: string | null;
}

const first = (v: string | undefined) => (v ?? "").split(":::")[0].trim();

/** Verein aus Labels wie „TSV-Trainer“, „JFV Trainer“ */
export function clubFromLabels(labels: string[]): string | null {
  for (const l of labels) {
    const m = l.match(/^\s*(TSV|JFV|FC\s?07|FSG|Italia|Fehlheim)[\s-]*Trainer/i);
    if (m) {
      const k = m[1].toUpperCase().replace(/\s/g, "");
      return k === "ITALIA" ? "Italia" : k === "FEHLHEIM" ? "Fehlheim" : k;
    }
  }
  return null;
}

export function parseGoogleContacts(text: string): ContactRow[] {
  const [head, ...rows] = parseCsv(text);
  if (!head) return [];
  const idx = (...names: string[]) => {
    for (const n of names) {
      const i = head.findIndex((h) => h.trim().toLowerCase() === n.toLowerCase());
      if (i >= 0) return i;
    }
    return -1;
  };
  const iFirst = idx("First Name", "Given Name"), iMiddle = idx("Middle Name", "Additional Name"), iLast = idx("Last Name", "Family Name");
  const iName = idx("Name", "File As"), iMail = idx("E-mail 1 - Value"), iPhone = idx("Phone 1 - Value"), iLabels = idx("Labels", "Group Membership");
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "") : "");
  return rows.map((r) => {
    const name = [get(r, iFirst), get(r, iMiddle), get(r, iLast)].map((x) => x.trim()).filter(Boolean).join(" ") || get(r, iName).trim();
    const labels = get(r, iLabels).split(":::").map((l) => l.trim().replace(/^\*\s*/, "")).filter(Boolean);
    return { name, email: first(get(r, iMail)).toLowerCase(), phone: first(get(r, iPhone)), labels, club: clubFromLabels(labels) };
  });
}
