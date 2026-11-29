import { Card, Flash, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readParams, type SP } from "@/lib/searchParams";
import { changePasswordAction, updatePhoneAction } from "../actions/auth";

export const metadata = { title: "Konto" };

export default async function AccountPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const { get } = await readParams(searchParams);
  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="Mein Konto" subtitle={`${user.name} · ${user.email}`} />
      <Flash ok={get("ok")} fehler={get("fehler")} />
      {(user.mustChangePassword || get("erstanmeldung")) && !get("ok") && (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Bitte ändere dein Startpasswort.
        </div>
      )}
      <div className="mb-4">
        <Card title="Telefonnummer">
          <form action={updatePhoneAction} className="space-y-3">
            <div>
              <label className="label" htmlFor="phone">Handynummer (für andere angemeldete Trainer sichtbar)</label>
              <input className="input" id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={user.phone ?? ""} placeholder="z. B. 0170 1234567" />
            </div>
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
