import { Card, Flash, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readParams, type SP } from "@/lib/searchParams";
import { PushToggle } from "@/components/PushToggle";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { pushEnabled, vapidPublicKey } from "@/lib/push";
import { changePasswordAction, logoutAction, sendTestPushAction, updateFzDataAction, updatePhoneAction, updatePushPrefsAction } from "../actions/auth";
import { fzComplete } from "@/lib/fuehrungszeugnis";
import { canUseFz } from "@/lib/fuehrungszeugnisAccess";
import { today } from "@/lib/time";

export const metadata = { title: "Konto" };

export default async function AccountPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const { get } = await readParams(searchParams);
  return (
    <div className="mx-auto max-w-md">
      <PageHeader
        title="Mein Konto"
        subtitle={`${user.name} · ${user.email}`}
        actions={
          <form action={logoutAction}>
            <button className="btn-secondary">Abmelden</button>
          </form>
        }
      />
      <Flash ok={get("ok")} fehler={get("fehler")} />
      {(user.mustChangePassword || get("erstanmeldung")) && !get("ok") && (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Bitte ändere dein Startpasswort.
        </div>
      )}
      <div className="mb-4">
        <Card title="Benachrichtigungen">
          {pushEnabled() ? (
            <div className="space-y-4">
              <PushToggle publicKey={vapidPublicKey()} />
              <p className="text-xs text-slate-500">
                Für dein Konto angemeldete Geräte:{" "}
                {db.select({ id: pushSubscriptions.id }).from(pushSubscriptions).where(eq(pushSubscriptions.userId, user.id)).all().length}
              </p>
              <form action={updatePushPrefsAction} className="space-y-2 text-sm">
                <label className="flex items-start gap-2">
                  <input type="checkbox" name="pushOwnTeam" defaultChecked={user.pushOwnTeam} className="mt-0.5" />
                  <span>Meine Teams: Training abgesagt bzw. wieder angesetzt, freigegebener Platz übernommen, Heimspiel neu, verlegt oder abgesetzt</span>
                </label>
                <label className="flex items-start gap-2">
                  <input type="checkbox" name="pushFreeSlots" defaultChecked={user.pushFreeSlots} className="mt-0.5" />
                  <span>Jeder frei gewordene Platz (abgesagte Trainings anderer Teams)</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-secondary btn-sm">Auswahl speichern</button>
                  <button className="btn-secondary btn-sm" formAction={sendTestPushAction}>Test senden</button>
                </div>
              </form>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Push-Benachrichtigungen sind auf diesem Server noch nicht eingerichtet.</p>
          )}
        </Card>
      </div>
      <div className="mb-4">
        <Card title="Telefonnummer">
          <form action={updatePhoneAction} className="space-y-3">
            <div>
              <label className="label" htmlFor="phone">Handynummer (für andere angemeldete Trainer sichtbar)</label>
              <input className="input" id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={user.phone ?? ""} placeholder="z. B. 0170 1234567" />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="phonePublic" defaultChecked={user.phonePublic} className="mt-0.5" />
              <span>
                Name und Handynummer <b>öffentlich</b> anzeigen – dann sehen auch Eltern und Spieler ohne Anmeldung auf der Teamseite, wie sie mich erreichen.
                <span className="block text-xs text-slate-500">Die E-Mail-Adresse bleibt nur für angemeldete Trainer sichtbar.</span>
              </span>
            </label>
            <button className="btn">Speichern</button>
          </form>
        </Card>
      </div>
      {canUseFz(user) && (
        <div className="mb-4 scroll-mt-4" id="fuehrungszeugnis">
          <Card title="Erweitertes Führungszeugnis">
            <p className="mb-3 text-sm text-slate-600">
              Mit diesen Angaben erstellt die Seite die Bestätigung des Vereins, mit der du beim Bürgerbüro ein erweitertes
              Führungszeugnis kostenlos beantragen kannst. Andere Trainer sehen diese Angaben nicht.
            </p>
            <form action={updateFzDataAction} className="space-y-3">
              <div>
                <label className="label" htmlFor="birthDate">Geburtsdatum</label>
                <input className="input" id="birthDate" name="birthDate" type="date" autoComplete="bday" min="1920-01-01" max={today()} defaultValue={user.birthDate ?? ""} />
              </div>
              <div>
                <label className="label" htmlFor="street">Straße und Hausnummer</label>
                <input className="input" id="street" name="street" autoComplete="street-address" maxLength={100} defaultValue={user.street ?? ""} placeholder="z. B. Darmstädter Straße 12" />
              </div>
              <div className="flex gap-2">
                <div className="w-28">
                  <label className="label" htmlFor="postalCode">PLZ</label>
                  <input className="input" id="postalCode" name="postalCode" inputMode="numeric" autoComplete="postal-code" pattern="\d{5}" maxLength={5} defaultValue={user.postalCode ?? ""} />
                </div>
                <div className="flex-1">
                  <label className="label" htmlFor="city">Ort</label>
                  <input className="input" id="city" name="city" autoComplete="address-level2" maxLength={60} defaultValue={user.city ?? ""} placeholder="z. B. Bensheim" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button className="btn">Speichern</button>
                {fzComplete(user) ? (
                  <a className="btn-secondary" href="/konto/fuehrungszeugnis" target="_blank" rel="noopener">Bestätigung erstellen (PDF)</a>
                ) : (
                  <span className="text-xs text-slate-500">Nach dem Speichern aller Angaben kannst du die Bestätigung als PDF erstellen.</span>
                )}
              </div>
            </form>
          </Card>
        </div>
      )}
      <Card title="Passwort ändern">
        <form action={changePasswordAction} className="space-y-3">
          <div>
            <label className="label" htmlFor="current">Aktuelles Passwort</label>
            <input className="input" id="current" name="current" type="password" autoComplete="current-password" required />
          </div>
          <div>
            <label className="label" htmlFor="password">Neues Passwort (mind. 8 Zeichen)</label>
            <input className="input" id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
          </div>
          <div>
            <label className="label" htmlFor="repeat">Neues Passwort wiederholen</label>
            <input className="input" id="repeat" name="repeat" type="password" autoComplete="new-password" minLength={8} required />
          </div>
          <button className="btn">Speichern</button>
        </form>
      </Card>
    </div>
  );
}
