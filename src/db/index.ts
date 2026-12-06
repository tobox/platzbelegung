import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";
import { installAudit } from "./audit";

export type DB = BetterSQLite3Database<typeof schema>;

const globalForDb = globalThis as unknown as { __db?: DB };

export function createDb(file = process.env.DATABASE_PATH ?? "./data/app.db"): DB {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  // busy_timeout zuerst, damit parallele Öffner (z. B. Test-Worker) nicht an der WAL-Umstellung scheitern
  sqlite.pragma("busy_timeout = 5000");
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  installAudit(sqlite);
  return drizzle(sqlite, { schema });
}

export const db: DB = globalForDb.__db ?? (globalForDb.__db = createDb());

export { schema };
