import { PageHeader } from "@/components/ui";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "App", description: pageDescription("/app") };

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white">{n}</span>
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </li>
  );
}

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <section className="card p-5">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold"><span aria-hidden>{icon}</span>{title}</h2>
      {children}
    </section>
  );
}

export default function AppPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Als App nutzen" subtitle="Ohne App-Store: die Webseite auf den Startbildschirm legen und Benachrichtigungen bekommen" />

      <div className="rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700">
        Die Webseite lässt sich wie eine App installieren: eigenes Symbol auf dem Startbildschirm, Vollbild ohne Adresszeile und –
        für angemeldete Trainer – <strong>Push-Benachrichtigungen</strong>, z. B. bei Trainingsabsagen, verlegten Heimspielen oder
        Antworten auf Reservierungen. Kostenlos, ohne App-Store, Updates kommen automatisch.
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Section title="iPhone / iPad" icon="📱">
          <ol className="space-y-3 text-sm">
            <Step n={1}>Diese Seite in <strong>Safari</strong> öffnen (andere Browser können auf dem iPhone keine Benachrichtigungen).</Step>
            <Step n={2}>Unten auf <strong>Teilen</strong> tippen (Quadrat mit Pfeil nach oben).</Step>
            <Step n={3}>Etwas nach unten scrollen und <strong>„Zum Home-Bildschirm“</strong> wählen, dann <strong>Hinzufügen</strong>.</Step>
            <Step n={4}>Die App über das neue Symbol auf dem Home-Bildschirm öffnen – <em>nicht</em> über Safari.</Step>
          </ol>
          <p className="mt-3 text-xs text-slate-500">Benachrichtigungen benötigen iOS 16.4 oder neuer.</p>
        </Section>

        <Section title="Android" icon="🤖">
          <ol className="space-y-3 text-sm">
            <Step n={1}>Diese Seite in <strong>Chrome</strong> oder <strong>Firefox</strong> öffnen.</Step>
            <Step n={2}>
              <strong>Chrome:</strong> oben rechts auf <strong>⋮</strong> → <strong>„Zum Startbildschirm hinzufügen“</strong> bzw. <strong>„App installieren“</strong>.
              <br />
              <strong>Firefox:</strong> auf <strong>⋮</strong> → <strong>„Installieren“</strong> bzw. <strong>„Zum Startbildschirm hinzufügen“</strong>.
            </Step>
            <Step n={3}>Bestätigen – das Symbol „Fußball Bensheim“ erscheint auf dem Startbildschirm.</Step>
            <Step n={4}>Die App über das Symbol öffnen.</Step>
          </ol>
          <p className="mt-3 text-xs text-slate-500">Bei manchen Herstellern (z. B. Samsung-Browser) heißt der Menüpunkt „Seite hinzufügen zu → Startbildschirm“.</p>
        </Section>
      </div>

      <Section title="Benachrichtigungen einschalten" icon="🔔">
        <p className="mb-3 text-sm text-slate-600">Nur für angemeldete Trainerinnen und Trainer. Auf jedem Gerät einmal einrichten.</p>
        <ol className="space-y-3 text-sm">
          <Step n={1}>Die installierte App öffnen und <strong>anmelden</strong>.</Step>
          <Step n={2}>Oben rechts auf den <strong>Kreis mit deinen Initialen</strong> tippen → <strong>Mein Konto</strong>.</Step>
          <Step n={3}>Bei <strong>Benachrichtigungen</strong> auf <strong>„Benachrichtigungen auf diesem Gerät aktivieren“</strong> tippen und die Nachfrage des Handys mit <strong>Erlauben</strong> bestätigen.</Step>
          <Step n={4}>Auswählen, worüber du informiert werden möchtest (eigene Teams, freie Plätze) und speichern.</Step>
          <Step n={5}>Mit <strong>„Test senden“</strong> prüfen, ob die Benachrichtigung ankommt.</Step>
        </ol>
        <div className="mt-4 rounded-md bg-slate-50 p-3 text-sm text-slate-600">
          <strong>Kommt nichts an?</strong> In den Handy-Einstellungen unter <em>Mitteilungen</em> bzw. <em>Benachrichtigungen</em> prüfen,
          ob sie für „Fußball Bensheim“ (iPhone) bzw. Chrome/Firefox (Android) erlaubt sind. Auf dem iPhone funktioniert es nur in der
          installierten App, nicht in Safari. Energiesparmodus kann Benachrichtigungen verzögern.
        </div>
      </Section>
    </div>
  );
}
