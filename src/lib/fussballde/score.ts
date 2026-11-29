import opentype from "opentype.js";

/**
 * fussball.de zeigt Ergebnisse mit einer verschleierten Schriftart an: Jede Ziffer ist ein
 * Zeichen aus dem Private-Use-Bereich, das je nach `data-obfuscation`-Schlüssel auf eine
 * andere Ziffer abgebildet wird. Die Zuordnung steht in den Glyphennamen der Schrift.
 */
const DIGITS: Record<string, string> = {
  zero: "0", one: "1", two: "2", three: "3", four: "4",
  five: "5", six: "6", seven: "7", eight: "8", nine: "9", hyphen: "-",
};

export type GlyphMap = Map<number, string>;

export function glyphMapFromFont(buf: ArrayBuffer): GlyphMap {
  const font = opentype.parse(buf);
  const map: GlyphMap = new Map();
  for (let i = 0; i < font.glyphs.length; i++) {
    const g = font.glyphs.get(i);
    const ch = g.name ? DIGITS[g.name] : undefined;
    if (!ch) continue;
    for (const u of g.unicodes ?? []) map.set(u, ch);
  }
  return map;
}

export function decodeScore(text: string, map: GlyphMap): number | null {
  let out = "";
  for (const c of text) {
    const cp = c.codePointAt(0)!;
    out += cp >= 0xe000 && cp <= 0xf8ff ? (map.get(cp) ?? "?") : c;
  }
  out = out.trim();
  return /^\d+$/.test(out) ? Number(out) : null;
}

export const fontUrl = (key: string) =>
  `https://www.fussball.de/export.fontface/-/format/ttf/id/${encodeURIComponent(key)}/type/font`;
