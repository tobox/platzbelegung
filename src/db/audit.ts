import { AsyncLocalStorage } from "node:async_hooks";
import type Database from "better-sqlite3";

/**
 * Änderungsprotokoll.
 * Jede Server-Action meldet ihren Benutzer mit `asActor(user)` an. Für die App-Verbindung werden TEMP-Trigger angelegt,
 * die bei INSERT/UPDATE/DELETE auf den Stammdaten-Tabellen eine Zeile in `audit_log` schreiben – aber nur, wenn ein
 * Benutzer angemeldet ist (automatische Importe, Migrationen und Änderungen per sqlite3-Konsole werden nicht protokolliert).
 */
type Actor = { id: number; name: string };
// global, weil Next.js Module je Route getrennt bündelt, die DB-Verbindung aber global geteilt wird
const g = globalThis as unknown as { __auditStore?: AsyncLocalStorage<Actor> };
const store = (g.__auditStore ??= new AsyncLocalStorage<Actor>());

/** Setzt den handelnden Benutzer für den Rest dieser Server-Action und gibt ihn unverändert zurück. */
export function asActor<T extends Actor>(user: T): T {
  store.enterWith({ id: user.id, name: user.name });
  return user;
}

/** Tabellen, deren Änderungen protokolliert werden, und Spalten, die nicht ins Protokoll gehören. */
export const AUDITED: Record<string, string[]> = {
  users: ["password_hash", "last_login_at", "created_at", "match_club_filter", "birth_date", "street", "postal_code", "city"],
  clubs: [],
  teams: [],
  team_trainers: [],
  venues: [],
  fields: [],
  seasons: [],
  closures: [],
  training_slots: [],
  slot_cancellations: ["created_at"],
  bookings: ["created_at"],
  matches: ["last_seen_at", "created_at"],
  venue_mappings: [],
  resources: [],
  reservations: ["created_at"],
  team_photos: ["created_at"],
};

export const RETENTION_MONTHS = 12;

export function installAudit(sqlite: Database.Database) {
  sqlite.function("audit_user_id", () => store.getStore()?.id ?? null);
  sqlite.function("audit_user_name", () => store.getStore()?.name ?? null);
  const has = (t: string) => !!sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t);
  if (!has("audit_log")) return;
  for (const [tbl, skip] of Object.entries(AUDITED)) {
    if (!has(tbl)) continue;
    const cols = (sqlite.prepare(`PRAGMA table_info(${tbl})`).all() as { name: string; pk: number }[]).filter((c) => !skip.includes(c.name));
    const json = (r: "NEW" | "OLD") => `json_object(${cols.map((c) => `'${c.name}', ${r}.\`${c.name}\``).join(", ")})`;
    const pk = cols.find((c) => c.pk === 1)?.name;
    const rowId = (r: string) => (pk ? `${r}.\`${pk}\`` : "NULL");
    const ins = (op: string, rid: string, before: string, after: string) =>
      `INSERT INTO main.audit_log (user_id, user_name, tbl, row_id, op, before, after) VALUES (audit_user_id(), audit_user_name(), '${tbl}', ${rid}, '${op}', ${before}, ${after});`;
    const extra = tbl === "users" ? ` OR NEW.password_hash IS NOT OLD.password_hash` : "";
    const afterUpd = tbl === "users" ? `json_set(${json("NEW")}, '$.passwort', CASE WHEN NEW.password_hash IS NOT OLD.password_hash THEN 'geändert' END)` : json("NEW");
    sqlite.exec(`
      DROP TRIGGER IF EXISTS temp.audit_${tbl}_i; DROP TRIGGER IF EXISTS temp.audit_${tbl}_u; DROP TRIGGER IF EXISTS temp.audit_${tbl}_d;
      CREATE TEMP TRIGGER audit_${tbl}_i AFTER INSERT ON main.${tbl} WHEN audit_user_id() IS NOT NULL
      BEGIN ${ins("insert", rowId("NEW"), "NULL", json("NEW"))} END;
      CREATE TEMP TRIGGER audit_${tbl}_u AFTER UPDATE ON main.${tbl} WHEN audit_user_id() IS NOT NULL AND (${json("NEW")} IS NOT ${json("OLD")}${extra})
      BEGIN ${ins("update", rowId("NEW"), json("OLD"), afterUpd)} END;
      CREATE TEMP TRIGGER audit_${tbl}_d AFTER DELETE ON main.${tbl} WHEN audit_user_id() IS NOT NULL
      BEGIN ${ins("delete", rowId("OLD"), json("OLD"), "NULL")} END;
    `);
  }
  sqlite.prepare(`DELETE FROM audit_log WHERE at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${RETENTION_MONTHS} months')`).run();
}
