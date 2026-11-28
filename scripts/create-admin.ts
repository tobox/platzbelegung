import { eq } from "drizzle-orm";
import { createDb } from "../src/db";
import { users } from "../src/db/schema";
import { generatePassword, hashPassword } from "../src/lib/password";

async function main() {
  const [email, name = "Administrator", pw] = process.argv.slice(2);
  if (!email) {
    console.error("Aufruf: npm run create-admin -- <email> [Name] [Passwort]");
    process.exit(1);
  }
  const db = createDb();
  const password = pw ?? generatePassword();
  const passwordHash = await hashPassword(password);
  const existing = db.select().from(users).where(eq(users.email, email.toLowerCase())).get();
  if (existing) {
    db.update(users).set({ role: "ADMIN", passwordHash, mustChangePassword: !pw }).where(eq(users.id, existing.id)).run();
    console.log(`Benutzer ${email} ist jetzt Admin. Neues Passwort: ${password}`);
  } else {
    db.insert(users).values({ email: email.toLowerCase(), name, passwordHash, role: "ADMIN", mustChangePassword: !pw }).run();
    console.log(`Admin ${email} angelegt. Passwort: ${password}`);
  }
}
main();
