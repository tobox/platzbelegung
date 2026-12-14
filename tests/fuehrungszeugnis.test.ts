import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { buildFzPdf, fzComplete, validateFzInput } from "@/lib/fuehrungszeugnis";

const ok = { birthDate: "1985-03-07", street: "Musterweg 12", postalCode: "64625", city: "Bensheim" };

describe("validateFzInput", () => {
  it("akzeptiert gültige und leere Angaben", () => {
    expect(validateFzInput(ok, "2026-12-14")).toBeNull();
    expect(validateFzInput({ birthDate: "", street: "", postalCode: "", city: "" }, "2026-12-14")).toBeNull();
  });
  it("lehnt ungültige Angaben ab", () => {
    expect(validateFzInput({ ...ok, birthDate: "1985-02-30" }, "2026-12-14")).toMatch(/Geburtsdatum/);
    expect(validateFzInput({ ...ok, birthDate: "2027-01-01" }, "2026-12-14")).toMatch(/Geburtsdatum/);
    expect(validateFzInput({ ...ok, birthDate: "1900-01-01" }, "2026-12-14")).toMatch(/Geburtsdatum/);
    expect(validateFzInput({ ...ok, postalCode: "6462" }, "2026-12-14")).toMatch(/Postleitzahl/);
  });
});

describe("fzComplete", () => {
  it("braucht alle vier Angaben", () => {
    expect(fzComplete(ok)).toBe(true);
    expect(fzComplete({ ...ok, city: null })).toBe(false);
  });
});

describe("buildFzPdf", () => {
  it("erstellt ein einseitiges A4-PDF", async () => {
    const bytes = await buildFzPdf({ name: "Max Mustermann", ...ok }, "2026-12-14");
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getTitle()).toContain("Max Mustermann");
  });
});
