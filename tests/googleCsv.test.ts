import { describe, expect, it } from "vitest";
import { parseGoogleContacts } from "@/lib/googleCsv";

const csv = [
  "First Name,Middle Name,Last Name,Labels,E-mail 1 - Label,E-mail 1 - Value,Phone 1 - Label,Phone 1 - Value",
  'Max,,Muster,TSV-Trainer ::: * myContacts,* Home,MAX@example.org ::: max2@example.org,Mobile,+49 170 1234567',
  '"Anna, Maria",,Beispiel,JFV Trainer ::: * myContacts,,anna@example.org,,"0151 23"',
  "Ohne,,Mail,* myContacts,,,,",
].join("\r\n");

describe("Google-CSV-Import", () => {
  it("liest Name, erste E-Mail/Telefon und Verein aus dem Label", () => {
    const r = parseGoogleContacts(csv);
    expect(r).toHaveLength(3);
    expect(r[0]).toMatchObject({ name: "Max Muster", email: "max@example.org", phone: "+49 170 1234567", club: "TSV" });
    expect(r[1]).toMatchObject({ name: "Anna, Maria Beispiel", email: "anna@example.org", club: "JFV" });
    expect(r[2]).toMatchObject({ email: "", club: null });
    expect(r[0].labels).toEqual(["TSV-Trainer", "myContacts"]);
  });
});
