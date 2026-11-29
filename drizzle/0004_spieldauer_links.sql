-- Link zu fussball.de
ALTER TABLE `matches` ADD `url` text;--> statement-breakpoint
-- Spieldauer je Team: 0 = automatisch nach Altersklasse (bisheriger Standardwert 120 war kein bewusster Wert).
-- Spalten-Default bleibt in SQLite technisch 120; die App setzt beim Anlegen immer explizit 0.
-- (Kein Neuaufbau der Tabelle teams, damit Wochenplan und Trainerzuordnungen nicht per Fremdschlüssel gelöscht werden.)
UPDATE `teams` SET `match_duration_min` = 0 WHERE `match_duration_min` = 120;
