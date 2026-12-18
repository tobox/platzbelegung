import { sql } from "drizzle-orm";
import {
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: text("created_at")
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
};

export const clubs = sqliteTable("clubs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  fussballDeClubId: text("fussball_de_club_id"),
  color: text("color").notNull().default("#64748b"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    /** Trainer erlaubt: Name + Handynummer auch für nicht angemeldete Besucher sichtbar */
    phonePublic: integer("phone_public", { mode: "boolean" }).notNull().default(false),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ["ADMIN", "TRAINER"] }).notNull().default("TRAINER"),
    clubId: integer("club_id").references(() => clubs.id, { onDelete: "set null" }),
    mustChangePassword: integer("must_change_password", { mode: "boolean" })
      .notNull()
      .default(true),
    lastLoginAt: text("last_login_at"),
    /** Push: Absagen/Zurücknahmen und Übernahmen bei eigenen Teams */
    pushOwnTeam: integer("push_own_team", { mode: "boolean" }).notNull().default(true),
    /** Push: jeder frei gewordene Platz */
    pushFreeSlots: integer("push_free_slots", { mode: "boolean" }).notNull().default(false),
    /** Berechtigung „Reservierungen“: darf Anfragen für Bus/Räume zusagen oder ablehnen */
    canApproveReservations: integer("can_approve_reservations", { mode: "boolean" }).notNull().default(false),
    /** Berechtigung „Hallenadmin“: darf alle Hallenbelegungen ändern (Wochenplan, Absagen, Buchungen) */
    canManageHalls: integer("can_manage_halls", { mode: "boolean" }).notNull().default(false),
    /** Spiele-Liste: zuletzt gewählter Vereinsfilter („alle“, „tsv-jfv“ oder Vereins-ID) */
    matchClubFilter: text("match_club_filter"),
    /** Bestätigung Führungszeugnis: Geburtsdatum (YYYY-MM-DD) und Anschrift – nur für den Trainer selbst, nicht im Änderungsprotokoll */
    birthDate: text("birth_date"),
    street: text("street"),
    postalCode: text("postal_code"),
    city: text("city"),
    ...timestamps,
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
});

export const teams = sqliteTable("teams", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  clubId: integer("club_id")
    .notNull()
    .references(() => clubs.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  ageGroup: text("age_group"),
  fussballDeTeamId: text("fussball_de_team_id"),
  /** eigene Belegungsdauer für Spiele (inkl. 30 Min. vor Anpfiff); 0 = automatisch nach Altersklasse */
  matchDurationMin: integer("match_duration_min").notNull().default(0).$defaultFn(() => 0),
  sortOrder: integer("sort_order").notNull().default(0),
  /** Haupttrainer (nur gültig, solange er in team_trainers steht); alle anderen Trainer sind Cotrainer */
  headTrainerId: integer("head_trainer_id").references(() => users.id, { onDelete: "set null" }),
});

export const teamTrainers = sqliteTable(
  "team_trainers",
  {
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.teamId, t.userId] })],
);

export const venues = sqliteTable("venues", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  address: text("address"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const fields = sqliteTable("fields", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  venueId: integer("venue_id")
    .notNull()
    .references(() => venues.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  surface: text("surface", { enum: ["Rasen", "Kunstrasen", "Halle", "Sonstiges"] })
    .notNull()
    .default("Kunstrasen"),
  /** 1 = nur ganz, 2 = Hälften, 4 = Viertel */
  division: integer("division").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
});

export const seasons = sqliteTable("seasons", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
});

export const closures = sqliteTable("closures", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  /** null = alle Plätze */
  fieldId: integer("field_id").references(() => fields.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
});

export const trainingSlots = sqliteTable(
  "training_slots",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    fieldId: integer("field_id")
      .notNull()
      .references(() => fields.id, { onDelete: "cascade" }),
    quarterMask: integer("quarter_mask").notNull().default(15),
    /** 1 = Montag … 7 = Sonntag */
    weekday: integer("weekday").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    /** training = regelmäßiges Training, spielbetrieb = für Heimspiele reserviertes Zeitfenster */
    kind: text("kind", { enum: ["training", "spielbetrieb"] }).notNull().default("training"),
    /** Optionale Einschränkung innerhalb der Saison, z. B. Winterzeit */
    validFrom: text("valid_from"),
    validTo: text("valid_to"),
    note: text("note"),
  },
  (t) => [index("slots_season_idx").on(t.seasonId, t.weekday)],
);

export const slotCancellations = sqliteTable(
  "slot_cancellations",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slotId: integer("slot_id")
      .notNull()
      .references(() => trainingSlots.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    cancelledBy: integer("cancelled_by").references(() => users.id, {
      onDelete: "set null",
    }),
    reason: text("reason"),
    ...timestamps,
  },
  (t) => [uniqueIndex("cancel_slot_date_idx").on(t.slotId, t.date)],
);

export const bookings = sqliteTable(
  "bookings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    date: text("date").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    fieldId: integer("field_id")
      .notNull()
      .references(() => fields.id, { onDelete: "cascade" }),
    quarterMask: integer("quarter_mask").notNull().default(15),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    note: text("note"),
    createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
    sourceCancellationId: integer("source_cancellation_id").references(
      () => slotCancellations.id,
      { onDelete: "set null" },
    ),
    ...timestamps,
  },
  (t) => [index("bookings_date_idx").on(t.date)],
);

export const matches = sqliteTable(
  "matches",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    matchNumber: text("match_number").notNull(),
    /** lokales Datum YYYY-MM-DD und Uhrzeit HH:MM (Europe/Berlin) */
    date: text("date").notNull(),
    kickoffTime: text("kickoff_time").notNull(),
    durationMin: integer("duration_min").notNull().default(120),
    status: text("status", { enum: ["geplant", "vorlaeufig", "abgesetzt"] })
      .notNull()
      .default("geplant"),
    homeTeamName: text("home_team_name").notNull(),
    awayTeamName: text("away_team_name").notNull(),
    /** fussball.de-Team-IDs, um Spiele eigenen Teams zuzuordnen */
    homeFdTeamId: text("home_fd_team_id"),
    awayFdTeamId: text("away_fd_team_id"),
    homeClubId: integer("home_club_id").references(() => clubs.id, { onDelete: "set null" }),
    awayClubId: integer("away_club_id").references(() => clubs.id, { onDelete: "set null" }),
    teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
    competition: text("competition"),
    ageGroup: text("age_group"),
    venueText: text("venue_text"),
    venueKey: text("venue_key"),
    fieldId: integer("field_id").references(() => fields.id, { onDelete: "set null" }),
    quarterMask: integer("quarter_mask").notNull().default(15),
    manualOverride: integer("manual_override", { mode: "boolean" }).notNull().default(false),
    /** Ergebnis laut fussball.de */
    /** Link zum Spiel auf fussball.de */
    url: text("url"),
    homeScore: integer("home_score"),
    awayScore: integer("away_score"),
    lastSeenAt: text("last_seen_at"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("matches_number_idx").on(t.matchNumber),
    index("matches_date_idx").on(t.date),
  ],
);

/** Web-Push-Anmeldungen (eine pro Gerät/Browser) */
export const pushSubscriptions = sqliteTable(
  "push_subscriptions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex("push_endpoint_idx").on(t.endpoint)],
);

export const venueMappings = sqliteTable("venue_mappings", {
  venueKey: text("venue_key").primaryKey(),
  venueText: text("venue_text").notNull(),
  /** null + ignore=false => noch nicht zugeordnet */
  fieldId: integer("field_id").references(() => fields.id, { onDelete: "set null" }),
  ignore: integer("ignore", { mode: "boolean" }).notNull().default(false),
  /** Standard-Platzteil für Spiele an diesem Spielort */
  quarterMask: integer("quarter_mask").notNull().default(15),
});

export const importRuns = sqliteTable("import_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  startedAt: text("started_at").notNull(),
  finishedAt: text("finished_at"),
  clubId: integer("club_id").references(() => clubs.id, { onDelete: "set null" }),
  status: text("status", { enum: ["running", "ok", "error"] }).notNull(),
  created: integer("created").notNull().default(0),
  updated: integer("updated").notNull().default(0),
  cancelled: integer("cancelled").notNull().default(0),
  message: text("message"),
});

export type Club = typeof clubs.$inferSelect;
export type User = typeof users.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Field = typeof fields.$inferSelect;
export type Venue = typeof venues.$inferSelect;
export type Season = typeof seasons.$inferSelect;
export type TrainingSlot = typeof trainingSlots.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Match = typeof matches.$inferSelect;

/** Reservierbare Ressourcen außerhalb der Plätze (Fußballbus, Räume …) */
export const resources = sqliteTable("resources", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  color: text("color").notNull().default("#64748b"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const reservations = sqliteTable(
  "reservations",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    requestedBy: integer("requested_by").references(() => users.id, { onDelete: "set null" }),
    teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
    purpose: text("purpose").notNull(),
    /** lokale Zeit „YYYY-MM-DDTHH:MM“ */
    start: text("start").notNull(),
    end: text("end").notNull(),
    status: text("status", { enum: ["angefragt", "bestaetigt", "abgelehnt", "storniert"] }).notNull().default("angefragt"),
    decidedBy: integer("decided_by").references(() => users.id, { onDelete: "set null" }),
    decidedAt: text("decided_at"),
    decisionNote: text("decision_note"),
    ...timestamps,
  },
  (t) => [index("reservations_start_idx").on(t.start)],
);

export type Resource = typeof resources.$inferSelect;
export type Reservation = typeof reservations.$inferSelect;

/** Änderungsprotokoll: wird per TEMP-Trigger der App-Verbindung befüllt (siehe src/db/audit.ts), 12 Monate aufbewahrt. */
export const auditLog = sqliteTable(
  "audit_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    at: text("at")
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
    userId: integer("user_id"),
    userName: text("user_name"),
    tbl: text("tbl").notNull(),
    rowId: integer("row_id"),
    op: text("op", { enum: ["insert", "update", "delete"] }).notNull(),
    before: text("before"),
    after: text("after"),
  },
  (t) => [index("audit_at_idx").on(t.at)],
);

/** Teamfoto je Team und Saison; Bilddateien liegen im Dateisystem (siehe src/lib/teamPhotos.ts). */
export const teamPhotos = sqliteTable(
  "team_photos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    /** relativer Pfad ohne Endung, z. B. "2026-27/12-a1b2c3" → .webp und -klein.webp */
    file: text("file").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    uploadedBy: integer("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    /** Trainer hat bestätigt, dass alle Abgebildeten bzw. deren Eltern mit der Veröffentlichung einverstanden sind */
    consentAt: text("consent_at").notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex("team_photos_team_season_idx").on(t.teamId, t.seasonId)],
);
