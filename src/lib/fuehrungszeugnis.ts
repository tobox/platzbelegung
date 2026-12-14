import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { isValidDate } from "@/lib/time";

/** Wer die Bestätigung unterschreibt (steht unten im Dokument). */
export const FZ_ISSUER = "Thomas Herrmann – Jugendleiter TSV Auerbach";
/** Vereine, für deren Trainer die Bestätigung des TSV gilt. */
export const FZ_CLUBS = ["TSV", "JFV"];

export interface FzPerson {
  name: string;
  birthDate: string; // YYYY-MM-DD
  street: string;
  postalCode: string;
  city: string;
}

export interface FzInput {
  birthDate: string;
  street: string;
  postalCode: string;
  city: string;
}

/** Prüft die Eingaben aus dem Konto; gibt eine Fehlermeldung oder null zurück. Leere Felder sind erlaubt (= löschen). */
export function validateFzInput(v: FzInput, todayIso: string): string | null {
  if (v.birthDate) {
    if (!isValidDate(v.birthDate)) return "Bitte ein gültiges Geburtsdatum eingeben.";
    const year = Number(v.birthDate.slice(0, 4));
    if (year < 1920 || v.birthDate > todayIso) return "Bitte ein gültiges Geburtsdatum eingeben.";
  }
  if (v.postalCode && !/^\d{5}$/.test(v.postalCode)) return "Bitte eine fünfstellige Postleitzahl eingeben.";
  if (v.street.length > 100 || v.city.length > 60) return "Straße oder Ort ist zu lang.";
  return null;
}

/** Alle Angaben vorhanden, um die Bestätigung zu erstellen? */
export function fzComplete(u: { birthDate: string | null; street: string | null; postalCode: string | null; city: string | null }): boolean {
  return !!(u.birthDate && u.street && u.postalCode && u.city);
}

const germanDate = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

/** Zerlegt Text in Zeilen, die in die angegebene Breite passen. */
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/ +/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(next, size) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Erstellt die „Bestätigung zur Vorlage bei der Meldebehörde“ für ein erweitertes Führungszeugnis
 * (nach der Vorlage „Erweitertes_Führungszeugnis_Beantragung_TSV“) als PDF.
 */
export async function buildFzPdf(person: FzPerson, todayIso: string, logoJpeg?: Uint8Array): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Bestätigung erweitertes Führungszeugnis – ${person.name}`);
  pdf.setAuthor("TSV Rot-Weiss Auerbach 1881 e.V.");
  pdf.setCreator("Fußball in Bensheim");
  const page: PDFPage = pdf.addPage([595.28, 841.89]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const italic = await pdf.embedFont(StandardFonts.HelveticaOblique);
  const black = rgb(0, 0, 0);
  const H = page.getHeight();
  const L = 70.85; // 2,5 cm Rand wie in der Vorlage
  const R = page.getWidth() - 70.85;
  const W = R - L;
  const text = (s: string, x: number, yTop: number, f = font, size = 10.5) => page.drawText(s, { x, y: H - yTop - size, size, font: f, color: black });
  const para = (s: string, yTop: number, size = 10.5, lead = 14.5) => {
    // „§ 72a SGB VIII“ usw. nicht auseinanderreißen (geschütztes Leerzeichen)
    const lines = wrap(s.replace(/(§|Abs\.|Nr\.|SGB) /g, "$1\u00a0"), font, size, W);
    lines.forEach((l, i) => text(l, L, yTop + i * lead, font, size));
    return yTop + lines.length * lead;
  };

  // Kopf: Vereinsanschrift im Rahmen, Logo rechts
  const boxTop = 85, boxBottom = 185;
  page.drawRectangle({ x: L, y: H - boxBottom, width: W, height: boxBottom - boxTop, borderColor: black, borderWidth: 0.75 });
  ["TSV Rot-Weiss Auerbach 1881 e.V.", "Saarstraße 56", "64625 Bensheim-Auerbach"].forEach((l, i) => text(l, L + 6, boxTop + 14 + i * 13, font, 10.5));
  if (logoJpeg) {
    const img = await pdf.embedJpg(logoJpeg);
    const h = 92;
    const w = (img.width / img.height) * h;
    page.drawImage(img, { x: L + 300, y: H - boxTop - h - 3, width: w, height: h });
  }

  text("Bestätigung", L, 215, bold, 18);

  let y = 265;
  y = para(
    "Zur Vorlage bei der örtlichen Meldebehörde für die Beantragung eines erweiterten Führungszeugnisses gem. § 30a Abs. 2 Bundeszentralregistergesetz (BZRG) (Belegart NE für private Zwecke, Verwendungszweck X33).",
    y,
  );
  y = para(
    "Hiermit wird bestätigt, dass der oben genannte Verein, TSV Auerbach, entsprechend § 72a SGB VIII die persönliche Eignung von Mitarbeiterinnen und Mitarbeitern zum Zwecke der Betreuung von Minderjährigen anhand eines erweiterten Führungszeugnisses gem. § 30a Abs. 1 Nr. 2a BZRG zu überprüfen hat.",
    y + 24,
  );

  y += 22;
  const fields: [string, string][] = [
    ["Frau/Herr", person.name],
    ["geboren am:", germanDate(person.birthDate)],
    ["wohnhaft", `${person.street}, ${person.postalCode} ${person.city}`],
  ];
  for (const [label, value] of fields) {
    text(label, L + 5, y);
    text(value, L + 85, y, bold);
    y += 21;
  }

  y = para(
    "ist hiermit aufgefordert, ein erweitertes Führungszeugnis nach § 30a BZRG zum Zwecke der Beschäftigung hier vorzulegen. Die Tätigkeit erfolgt ehrenamtlich und wir beantragen eine Gebührenbefreiung. Wir bitten um umgehende Übermittlung an den Antragsteller.",
    y + 8,
    10.5,
    16,
  );

  // Ort/Datum und Aussteller nebeneinander
  const lineY = y + 62;
  const colW = (W - 30) / 2;
  const cols: [string, string][] = [
    [`Bensheim, den ${germanDate(todayIso)}`, "Ort und Datum"],
    [FZ_ISSUER, "Name und Funktion"],
  ];
  cols.forEach(([value, label], i) => {
    const x = L + i * (colW + 30);
    const size = Math.min(10.5, (colW / font.widthOfTextAtSize(value, 10.5)) * 10.5);
    text(value, x, lineY - size - 4, font, size);
    page.drawLine({ start: { x, y: H - lineY }, end: { x: x + colW, y: H - lineY }, thickness: 0.5, color: black });
    text(label, x, lineY + 4, font, 9);
  });

  text("Dieses Dokument wurde elektronisch erstellt und ist ohne Unterschrift gültig.", L, lineY + 40, italic, 10);

  return pdf.save();
}
