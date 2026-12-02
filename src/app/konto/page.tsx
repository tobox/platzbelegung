import { Card, Flash, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readParams, type SP } from "@/lib/searchParams";
import { PushToggle } from "@/components/PushToggle";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { pushEnabled, vapidPublicKey } from "@/lib/push";
import { changePasswordAction, logoutAction, sendTestPushAction, updatePhoneAction, updatePushPrefsAction } from "../actions/auth";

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
