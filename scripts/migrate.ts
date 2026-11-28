import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { createDb } from "../src/db";

const db = createDb();
migrate(db, { migrationsFolder: "./drizzle" });
console.log("Migrationen angewendet.");
