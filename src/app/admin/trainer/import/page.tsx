import { PageHeader } from "@/components/ui";
import { TrainerImport } from "@/components/TrainerImport";
import { db } from "@/db";
import { clubs, users } from "@/db/schema";
import { importTrainersAction } from "@/app/actions/admin";

export const metadata = { title: "Trainer importieren" };

export default function TrainerImportPage() {
  const emails = db.select({ email: users.email }).from(users).all().map((u) => u.email.toLowerCase());
  const clubList = db.select({ shortName: clubs.shortName }).from(clubs).all().filter((c) => !["Gäste", "Sonstige"].includes(c.shortName));
  return (
    <div className="space-y-4">
      <PageHeader
        title="Trainer aus Google-Kontakten importieren"
        subtitle="Verein wird aus Labels wie „TSV-Trainer“ oder „JFV Trainer“ erkannt. Teams danach wie gewohnt zuordnen."
      />
      <TrainerImport action={importTrainersAction} existingEmails={emails} clubs={clubList} />
      <p className="text-sm text-slate-600">
        Die neuen Zugänge erhalten ein zufälliges Passwort, das nicht angezeigt wird. Zum Weitergeben in der Trainerliste bei der Person
        auf „Passwort neu“ klicken – das Startpasswort lässt sich dann kopieren oder direkt per WhatsApp teilen.
      </p>
    </div>
  );
}
