import { PageHeader } from "@/components/ui";

export const metadata = { title: "Neue Spieler / Spielerwechsel" };

const LINKS = {
  eintritt: "https://tsv-auerbach.org/eintritt/",
  eintrittPdf: "https://tsv-auerbach.org/wp-content/uploads/2025/03/2025-03-27-Eintrittserklaerung-TSV.pdf",
  abteilung: "https://www.tsvcloud.org/index.php/s/dP8dqD63iLQfJft",
  passantrag: "https://hfv-online.de/wp-content/uploads/2026/01/Vereinswechsel.pdf",
  vollmacht: "https://hfv-online.de/wp-content/uploads/2026/01/Vollmacht_stellvertretende_Abmeldung.pdf",
  passwesen: "https://hfv-online.de/passstelle/",
  formulare: "https://hfv-online.de/formulare-2/",
  wechselInfo: "https://hfv-online.de/vereinswechsel/",
};

const TSV = { name: "TSV Rot-Weiß Auerbach 1881 e.V.", nr: "36003" };
const JFV = { name: "JFV Bensheim/Auerbach 2013 e.V.", nr: "36004" };

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 underline decoration-brand-700/30 underline-offset-2 hover:decoration-brand-700">
      {children} ↗
    </a>
  );
}

function Verein({ label, v }: { label: string; v: { name: string; nr: string } }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
      <span className="w-32 shrink-0 text-slate-500">{label}</span>
      <span className="font-semibold">{v.name}</span>
      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">Nr. {v.nr}</span>
    </div>
  );
}

type Case = { id: string; title: string; who: string; club: "TSV" | "JFV"; neu: boolean };
const CASES: Case[] = [
  { id: "neu-tsv", title: "Neuer Spieler – TSV Auerbach", who: "G- bis E-Jugend, TSV-C-Jugend", club: "TSV", neu: true },
  { id: "neu-jfv", title: "Neuer Spieler – JFV Bensheim/Auerbach", who: "D- bis A-Jugend inkl. JFV-C-Jugend (ohne TSV-C-Jugend)", club: "JFV", neu: true },
  { id: "wechsel-tsv", title: "Vereinswechsel – TSV Auerbach", who: "G- bis E-Jugend, TSV-C-Jugend", club: "TSV", neu: false },
  { id: "wechsel-jfv", title: "Vereinswechsel – JFV Bensheim/Auerbach", who: "D- bis A-Jugend inkl. JFV-C-Jugend (ohne TSV-C-Jugend)", club: "JFV", neu: false },
];

function CaseCard({ c }: { c: Case }) {
  return (
    <section id={c.id} className="card scroll-mt-4 p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold text-white ${c.neu ? "bg-emerald-600" : "bg-sky-600"}`}>
          {c.neu ? "Erste Spielberechtigung" : "Wechsel von anderem Verein"}
        </span>
        <h3 className="text-base font-semibold">{c.title}</h3>
      </div>
      <p className="mb-4 text-sm text-slate-500">{c.who}</p>
      <ol className="space-y-4">
        <Step n={1}>
          <Ext href={LINKS.passantrag}>Spielerpassantrag bzw. Vereinswechselantrag</Ext>
          <div className="mt-2 space-y-1 rounded-md bg-slate-50 p-3">
            <Verein label="Antragst. Verein" v={c.club === "TSV" ? TSV : JFV} />
            {c.club === "JFV" ? <Verein label="Stammverein" v={TSV} /> : (
              <div className="flex gap-2 text-sm"><span className="w-32 shrink-0 text-slate-500">Stammverein</span><span className="font-semibold text-amber-700">leer lassen!</span></div>
            )}
          </div>
        </Step>
        {c.neu ? (
          <>
            <Step n={2}>Attest vom Kinderarzt</Step>
            <Step n={3}>Kopie von Reisepass, Personalausweis oder Geburtsurkunde</Step>
          </>
        ) : (
          <Step n={2}>
            <Ext href={LINKS.vollmacht}>Vollmacht für die Abmeldung</Ext>
            <p className="mt-1 text-sm text-slate-600">Falls die Passnummer bekannt ist, bitte vermerken.</p>
          </Step>
        )}
      </ol>
    </section>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white">{n}</span>
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </li>
  );
}

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Neue Spieler / Spielerwechsel" subtitle="Spielberechtigung beantragen – was ist zu tun?" />

      <nav className="card p-4 text-sm">
        <div className="mb-1 font-semibold">Inhalt</div>
        <ul className="list-inside list-disc text-brand-700">
          <li><a href="#neue-spieler" className="hover:underline">Neue Spieler im Verein – Spielberechtigung beantragen</a></li>
        </ul>
      </nav>

      <h2 id="neue-spieler" className="scroll-mt-4 border-b-2 border-brand-700 pb-1 text-lg font-bold">Neue Spieler im Verein</h2>

      <section className="card p-5">
        <h3 className="mb-3 font-semibold">Schritt 1 – für alle Fälle: Vereinseintritt</h3>
        <ul className="space-y-3 text-sm leading-relaxed">
          <li>
            Der Eintritt ist nur noch online möglich: <Ext href={LINKS.eintritt}>Eintritt TSV Auerbach</Ext>. Nur im Notfall – etwa wenn
            die Geschäftsstelle wegen eines Antrags „Neue Wege“ darum bittet – das <Ext href={LINKS.eintrittPdf}>Eintrittsformular (PDF)</Ext> verwenden.
          </li>
          <li>
            <strong>Abteilung Fußball</strong> ankreuzen und möglichst alle weiteren Kästchen der Einwilligungserklärung – das macht den
            Papierkram wesentlich einfacher.
          </li>
          <li>
            Auch bei einer Familienmitgliedschaft der Eltern muss <strong>jedes Kind einzeln</strong> Mitglied werden. Wer schon Mitglied ist,
            braucht kein neues Eintrittsformular.
          </li>
          <li>
            Der Spieler sollte (nicht muss) Mitglied der Abteilung mit dem höchsten Beitrag sein: <Ext href={LINKS.abteilung}>Formular Abteilungswechsel</Ext>
          </li>
          <li className="rounded-md bg-slate-50 p-3">
            <strong>Finanzschwache Familien</strong> können den Mitgliedsbeitrag über „Neue Wege“ beantragen. Diesen Antrag stellen die
            Familien selbst bei der Geschäftsstelle des TSV Auerbach (Saarstr. 56). Der normale Mitgliedsantrag wird trotzdem ausgefüllt,
            nur der SEPA-Teil bleibt frei.
          </li>
        </ul>
      </section>

      <section className="card p-5">
        <h3 className="mb-3 font-semibold">Welcher Fall liegt vor?</h3>
        <p className="mb-3 text-sm text-slate-600">
          Entscheidend sind zwei Fragen: Hatte der Spieler schon eine Spielberechtigung im DFBnet (Wechsel) oder ist es die erste
          (neue Spielberechtigung)? Und für welchen Verein wird beantragt?
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="p-2" />
                <th className="p-2 text-left">G- bis E-Jugend<br /><span className="font-normal text-slate-500">und TSV-C-Jugend → TSV</span></th>
                <th className="p-2 text-left">D- bis A-Jugend<br /><span className="font-normal text-slate-500">inkl. JFV-C-Jugend → JFV</span></th>
              </tr>
            </thead>
            <tbody>
              {[true, false].map((neu) => (
                <tr key={String(neu)} className="border-t border-slate-200">
                  <th className="p-2 text-left font-medium">{neu ? "Noch nie gespielt" : "Wechsel von anderem Verein"}</th>
                  {(["TSV", "JFV"] as const).map((club) => {
                    const c = CASES.find((x) => x.neu === neu && x.club === club)!;
                    return (
                      <td key={club} className="p-2">
                        <a href={`#${c.id}`} className="block rounded-md border border-slate-200 px-3 py-2 hover:border-brand-700 hover:bg-slate-50">
                          {c.title.split(" – ")[0]} {club} →
                        </a>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-slate-600">Bei der JFV (D- bis A-Jugend) ist der Stammverein immer der TSV Auerbach.</p>
      </section>

      <h3 className="pt-2 font-semibold">Schritt 2 – Unterlagen je nach Fall</h3>
      {CASES.map((c) => <CaseCard key={c.id} c={c} />)}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="mb-1 font-semibold">⚡ Soll es schnell gehen?</div>
          Die <strong>vollständigen</strong> Dokumente per Handyfoto an den Jugendleiter schicken – alle auf einmal.
        </div>
        <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="mb-1 font-semibold">📥 Wohin mit den Unterlagen?</div>
          Alles beim Trainer oder Jugendleiter abgeben – <strong>nichts</strong> bei der Geschäftsstelle einwerfen.
        </div>
      </div>

      <section className="card p-5">
        <h3 className="mb-2 font-semibold">Weitere Infos zum Passwesen</h3>
        <p className="mb-3 text-sm text-slate-600">Zweitspielrecht, Gastspielrecht, Testspielrecht, Umschreibungen JFV usw.:</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <li><Ext href={LINKS.passwesen}>Passwesen HFV</Ext></li>
          <li><Ext href={LINKS.formulare}>Formulare</Ext></li>
          <li><Ext href={LINKS.wechselInfo}>Infos zum Vereinswechsel</Ext></li>
        </ul>
      </section>
    </div>
  );
}
