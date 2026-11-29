import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseClubMatchplan } from "../src/lib/fussballde/parse";
import { decodeScore, glyphMapFromFont } from "../src/lib/fussballde/score";

const buf = readFileSync("tests/fixtures/fussballde/score-font-cvxzxvwh.ttf");
const map = glyphMapFromFont(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

describe("Ergebnisse", () => {
  it("entschlüsselt die Ziffern über die Glyphennamen", () => {
    expect(decodeScore("", map)).toBe(1);
    expect(decodeScore("", map)).toBe(9);
    expect(decodeScore("", map)).toBe(10);
    expect(decodeScore("", map)).toBeNull(); // "-" = kein Ergebnis
  });

  it("liest verschleierte Ergebnisse aus dem Spielplan", () => {
    const html = `<table><tbody>
      <tr class="row-headline"><td>Sonntag, 06.09.2026 - 15:00 Uhr | Herren | Kreisoberliga</td></tr>
      <tr class="row-competition"><td class="column-date">15:00</td><td>x</td><td>ME | 123</td></tr>
      <tr><td class="column-club"><div class="club-name">A</div></td><td class="column-club"><div class="club-name">B</div></td>
      <td class="column-score"><a href="/-/spiel/X1"><span data-obfuscation="cvxzxvwh" class="score-left">&#xE665;</span><span class="colon">:</span><span data-obfuscation="cvxzxvwh" class="score-right">&#xE652;<span class="icon-verified"></span></span></a></td></tr>
    </tbody></table>`;
    const [m] = parseClubMatchplan(html).matches;
    expect(m.rawScore).toEqual({ key: "cvxzxvwh", home: "", away: "" });
    expect(decodeScore(m.rawScore!.home, map)).toBe(1);
    expect(decodeScore(m.rawScore!.away, map)).toBe(3);
  });
});
