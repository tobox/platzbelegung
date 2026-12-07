import { redirect } from "next/navigation";
import { Flash } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { readParams, type SP } from "@/lib/searchParams";
import { loginAction } from "../actions/auth";

export const metadata = { title: "Anmelden", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  if (await getCurrentUser()) redirect("/trainer");
  return (
    <div className="mx-auto mt-10 max-w-sm">
      <div className="card p-6">
        <h1 className="mb-1 text-lg font-semibold">Anmelden</h1>
        <p className="mb-4 text-sm text-slate-500">Für Trainer und Platzverwaltung. Zugangsdaten erhältst du von der Platzverwaltung.</p>
        <Flash fehler={get("fehler")} ok={get("ok")} />
        <form action={loginAction} className="space-y-3">
          <input type="hidden" name="next" value={get("next") ?? "/trainer"} />
          <div>
            <label className="label" htmlFor="email">E-Mail</label>
            <input className="input" id="email" name="email" type="email" autoComplete="username" required autoFocus />
          </div>
          <div>
            <label className="label" htmlFor="password">Passwort</label>
            <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <button className="btn w-full">Anmelden</button>
        </form>
      </div>
    </div>
  );
}
