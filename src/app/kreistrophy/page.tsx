import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import {
  allTeams,
  KREISTROPHY_SEASON,
  ktColor,
  moves,
  SPIELTAGE,
  teamPath,
  TOTAL_SPIELTAGE,
  type KtColor,
} from "@/lib/kreistrophy";
import { readParams, type SP } from "@/lib/searchParams";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "Kreistrophy E-Jugend", description: pageDescription("/kreistrophy") };

const COL_W = 200;
const GAP_X = 84;
const HEAD_H = 34;
const GROUP_HEAD = 24;
const ROW_H = 24;
const CHIP_H = 20;
const GROUP_PAD = 6;
const GAP_Y = 14;
const GROUP_H = GROUP_HEAD + 6 * ROW_H + GROUP_PAD;

const UP = "#16a34a";
const DOWN = "#d97706";

const CLUB_STYLE: Record<KtColor, { fill: string; text: string; label: string }> = {
  TSV: { fill: "#cc0001", text: "#ffffff", label: "TSV Auerbach" },
  FC07: { fill: "#111111", text: "#ffffff", label: "FC 07 Bensheim" },
  FSG: { fill: "#1e40af", text: "#ffffff", label: "FSG Bensheim" },
  FEHLHEIM: { fill: "#15803d", text: "#ffffff", label: "VfR Fehlheim" },
  GRONAU: { fill: "#facc15", text: "#1f2937", label: "SG Gronau" },
  SCHWANHEIM: { fill: "#7c3aed", text: "#ffffff", label: "Schwanheim" },
};

const colX = (i: number) => i * (COL_W + GAP_X);
const groupY = (g: number) => HEAD_H + g * (GROUP_H + GAP_Y);
const chipY = (g: number, r: number) => groupY(g) + GROUP_HEAD + r * ROW_H;

function position(stIdx: number) {
  const pos = new Map<string, { g: number; r: number }>();
  SPIELTAGE[stIdx].groups.forEach((grp, g) => grp.teams.forEach((t, r) => pos.set(t, { g, r })));
  return pos;
}

export default async function KreistrophyPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const teams = allTeams();
  const selected = teams.includes(get("team") ?? "") ? get("team")! : null;
  const groupCount = Math.max(...SPIELTAGE.map((s) => s.groups.length));
  const width = SPIELTAGE.length * COL_W + (SPIELTAGE.length - 1) * GAP_X;
  const height = groupY(groupCount) - GAP_Y + 4;
  const positions = SPIELTAGE.map((_, i) => position(i));
  const own = teams.filter((t) => ktColor(t)).sort((a, b) => a.localeCompare(b, "de"));
  const dim = (t: string) => (selected && t !== selected ? 0.3 : 1);
  const href = (t: string) => (t === selected ? "/kreistrophy" : `/kreistrophy?team=${encodeURIComponent(t)}`);

  type Arrow = { team: string; d: number; x1: number; y1: number; x2: number; y2: number };
  const arrows: Arrow[] = [];
  for (let i = 0; i + 1 < SPIELTAGE.length; i++) {
    const mv = moves(SPIELTAGE[i], SPIELTAGE[i + 1]);
    for (const [team, d] of mv) {
      const a = positions[i].get(team)!;
      const b = positions[i + 1].get(team)!;
      arrows.push({
        team,
        d,
        x1: colX(i) + COL_W,
        y1: chipY(a.g, a.r) + CHIP_H / 2,
        x2: colX(i + 1) - 4,
        y2: chipY(b.g, b.r) + CHIP_H / 2,
      });
    }
  }
  // Bleiber zuerst (unten), dann Wechsel, ausgewähltes Team ganz oben
  arrows.sort((a, b) => Number(a.d !== 0) - Number(b.d !== 0) || Number(a.team === selected) - Number(b.team === selected));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kreistrophy Bergstraße"
        subtitle={`E-Jugend · Saison ${KREISTROPHY_SEASON} · Spieltag ${SPIELTAGE.length} von ${TOTAL_SPIELTAGE}`}
      />

      <Card title="Bensheimer Teams">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Team</th>
                {SPIELTAGE.map((s) => (
                  <th key={s.nr} className="text-center">ST {s.nr}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {own.map((t) => {
                const path = teamPath(t);
                const c = CLUB_STYLE[ktColor(t)!];
                return (
                  <tr key={t} className={t === selected ? "bg-slate-50" : undefined}>
                    <td>
                      <Link href={href(t)} className="inline-flex items-center gap-2 font-medium hover:underline">
                        <span className="size-2.5 rounded-full" style={{ background: c.fill }} />
                        {t}
                      </Link>
                    </td>
                    {path.map((g, i) => {
                      const prev = i > 0 ? path[i - 1] : null;
                      const d = g !== null && prev !== null ? g - prev : 0;
                      return (
                        <td key={i} className="text-center whitespace-nowrap">
                          {d < 0 && <span style={{ color: UP }}>▲ </span>}
                          {d > 0 && <span style={{ color: DOWN }}>▼ </span>}
                          <span className="font-mono">{g ?? "–"}</span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-500">Zahl = Gruppe am jeweiligen Spieltag (Gruppe 1 ist die stärkste). Team antippen, um seinen Weg im Diagramm hervorzuheben.</p>
      </Card>

      <Card
        title="Gruppen und Auf-/Abstieg"
        actions={selected && <Link href="/kreistrophy" className="btn-secondary btn-sm">Hervorhebung aufheben</Link>}
      >
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5"><svg width="28" height="10"><line x1="0" y1="5" x2="22" y2="5" stroke={UP} strokeWidth="2.5" /><path d="M20 1 L27 5 L20 9 z" fill={UP} /></svg>Aufstieg</span>
          <span className="inline-flex items-center gap-1.5"><svg width="28" height="10"><line x1="0" y1="5" x2="22" y2="5" stroke={DOWN} strokeWidth="2.5" /><path d="M20 1 L27 5 L20 9 z" fill={DOWN} /></svg>Abstieg</span>
          <span className="inline-flex items-center gap-1.5"><svg width="28" height="10"><line x1="0" y1="5" x2="26" y2="5" stroke="#cbd5e1" strokeWidth="1.5" /></svg>bleibt</span>
          {(Object.keys(CLUB_STYLE) as KtColor[])
            .filter((k) => teams.some((t) => ktColor(t) === k))
            .map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5"><span className="size-3 rounded" style={{ background: CLUB_STYLE[k].fill }} />{CLUB_STYLE[k].label}</span>
            ))}
        </div>
        <div className="-mx-4 overflow-x-auto px-4 pb-2">
          <svg width={width + 16} height={height} viewBox={`-8 0 ${width + 16} ${height}`} className="block" role="img" aria-label="Gruppeneinteilung je Spieltag mit Auf- und Abstiegen">
            <defs>
              <marker id="kt-up" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={UP} /></marker>
              <marker id="kt-down" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={DOWN} /></marker>
            </defs>

            {/* Kasten je Gruppe und Spieltag */}
            {SPIELTAGE.map((st, i) =>
              st.groups.map((_, g) => (
                <rect key={`${i}-${g}`} x={colX(i) - 6} y={groupY(g)} width={COL_W + 12} height={GROUP_H} rx={8} fill="#f1f5f9" stroke="#e2e8f0" />
              )),
            )}

            {arrows.map((a, i) => {
              const mx = (a.x1 + a.x2) / 2;
              const isSel = a.team === selected;
              const moving = a.d !== 0;
              const color = a.d < 0 ? UP : a.d > 0 ? DOWN : "#cbd5e1";
              const op = selected ? (isSel ? 1 : 0.12) : moving ? 0.9 : 0.7;
              return (
                <path
                  key={i}
                  d={`M${a.x1} ${a.y1} C${mx} ${a.y1} ${mx} ${a.y2} ${a.x2} ${a.y2}`}
                  fill="none"
                  stroke={isSel && !moving ? "#64748b" : color}
                  strokeWidth={isSel ? 3.5 : moving ? 2.25 : 1.25}
                  opacity={op}
                  markerEnd={moving ? `url(#kt-${a.d < 0 ? "up" : "down"})` : undefined}
                />
              );
            })}

            {SPIELTAGE.map((st, i) => (
              <g key={st.nr}>
                <text x={colX(i) + COL_W / 2} y={18} textAnchor="middle" fontSize={14} fontWeight={600} fill="#0f172a">Spieltag {st.nr}</text>
                {st.groups.map((grp, g) => (
                  <g key={g}>
                    <text x={colX(i) + 4} y={groupY(g) + 16} fontSize={11} fontWeight={600} fill="#334155">
                      Gruppe {g + 1}
                      {grp.host && <tspan fontWeight={400} fill="#94a3b8">{`  · ${grp.host}`}</tspan>}
                    </text>
                    {grp.teams.map((t, r) => {
                      const club = ktColor(t);
                      const s = club ? CLUB_STYLE[club] : null;
                      const y = chipY(g, r);
                      return (
                        <a key={t} href={href(t)} style={{ opacity: dim(t) }}>
                          <title>{t}</title>
                          <rect
                            x={colX(i)}
                            y={y}
                            width={COL_W}
                            height={CHIP_H}
                            rx={5}
                            fill={s?.fill ?? "#ffffff"}
                            stroke={t === selected ? "#0f172a" : s ? "none" : "#e2e8f0"}
                            strokeWidth={t === selected ? 2 : 1}
                          />
                          <text x={colX(i) + 8} y={y + 14} fontSize={11.5} fontWeight={s ? 600 : 400} fill={s?.text ?? "#334155"}>{t}</text>
                        </a>
                      );
                    })}
                  </g>
                ))}
              </g>
            ))}
          </svg>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Innerhalb einer Gruppe stehen die Teams in der Reihenfolge ihres Startfelds (oben Feld 3, unten Feld 1). Pfeile zeigen, in welcher Gruppe ein Team am nächsten Spieltag spielt.
        </p>
      </Card>

      <Card title="So funktioniert die Kreistrophy">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
          <li>Alle E-Jugend-Teams des Kreises Bergstraße spielen an {TOTAL_SPIELTAGE} Spieltagen in Gruppen zu je 6 Teams – niemand scheidet aus.</li>
          <li>An jedem Spieltag wird auf 3 Feldern gespielt (5 Runden à 12 Minuten). Wer gewinnt, steigt ein Feld auf (bzw. bleibt auf dem Top-Feld) und bekommt 2 Punkte; wer verliert, steigt ab und bekommt 0 Punkte. Bei Unentschieden steigt auf, wer das letzte Tor erzielt hat.</li>
          <li>Nach jedem Spieltag steigen die zwei punktbesten Teams einer Gruppe in die nächsthöhere Gruppe auf, die zwei schwächsten steigen ab. Die Punkte zählen nur für diesen Spieltag.</li>
          <li>Die Absteiger aus der höheren Gruppe starten am nächsten Spieltag auf Feld 3, die Aufsteiger auf Feld 1.</li>
          <li>Ins Finale kommen die 6 Teams, die nach dem 6. Spieltag in Gruppe 1 stehen.</li>
        </ul>
      </Card>
    </div>
  );
}
