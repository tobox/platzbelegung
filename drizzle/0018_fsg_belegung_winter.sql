-- FSG-Belegungsplan ab 23.11.2026 (Quelle: „2.5_Belegungsplan_FSG_ab_23.11.2026“, Rückmeldung FSG vom 02.12.2026)
-- K1 = Nordhälfte FSG-Kunstrasen (Maske 3), K2 = Südhälfte (12), K1/K2 = ganzer Platz (15)
-- Drittel → links Q1 (1), mitte Q2 (2), rechts K2 (12); I1 = Südhälfte Kunstrasen Italia (12)
-- Gültig 23.11.2026 – 31.03.2027
UPDATE `teams` SET `name` = 'FSG D2/D3'
WHERE `name` = 'FSG D2' AND NOT EXISTS (SELECT 1 FROM `teams` WHERE `name` = 'FSG D2/D3');
--> statement-breakpoint
INSERT INTO `teams` (`club_id`, `name`, `age_group`, `sort_order`)
SELECT c.id, x.name, x.ag, 500 + x.so FROM (
  SELECT 'FSG' AS club, 'FSG F1' AS name, 'F-Junioren' AS ag, 1 AS so
  UNION ALL SELECT 'FSG', 'FSG F2', 'F-Junioren', 2
  UNION ALL SELECT 'FSG', 'FSG E1', 'E-Junioren', 3
  UNION ALL SELECT 'FSG', 'FSG E2', 'E-Junioren', 4
  UNION ALL SELECT 'FSG', 'FSG D1', 'D-Junioren', 5
  UNION ALL SELECT 'FSG', 'FSG D2/D3', 'D-Junioren', 6
  UNION ALL SELECT 'FSG', 'FSG C1', 'C-Junioren', 7
  UNION ALL SELECT 'FSG', 'FSG C2/B-Juniorinnen', 'C-Junioren', 8
  UNION ALL SELECT 'FSG', 'FSG B1/2', 'B-Junioren', 9
  UNION ALL SELECT 'FSG', 'FSG Senioren 1', 'Senioren', 10
  UNION ALL SELECT 'FSG', 'FSG Senioren 2/3', 'Senioren', 11
  UNION ALL SELECT 'FSG', 'FSG AH', 'Senioren', 12
  UNION ALL SELECT 'Fehlheim', 'Fehlheim Senioren', 'Senioren', 20
  UNION ALL SELECT 'Fehlheim', 'Fehlheim F1/F2', 'F-Junioren', 21
  UNION ALL SELECT 'Gäste', 'Schwanheim Senioren', 'Senioren', 30
  UNION ALL SELECT 'Gäste', 'SG Gronau F1', 'F-Junioren', 31
) x JOIN `clubs` c ON c.short_name = x.club
WHERE NOT EXISTS (SELECT 1 FROM `teams` t WHERE t.name = x.name);
--> statement-breakpoint
-- generische „FSG“-Blöcke und Samstags-„Spielbetrieb FSG“ löschen
DELETE FROM `training_slots` WHERE `team_id` IN (SELECT t.id FROM `teams` t JOIN `clubs` c ON c.id = t.club_id WHERE c.short_name = 'FSG' AND t.name IN ('FSG', 'Spielbetrieb FSG'));
--> statement-breakpoint
-- übrige alte Belegungen Mo–Fr auf FSG-Kunstrasen (außer Schönberg) und Italia-Südhälfte (FSG + Gäste) enden am 22.11.2026
UPDATE `training_slots` SET `valid_to` = '2026-11-22'
WHERE `weekday` BETWEEN 1 AND 5 AND `kind` = 'training'
  AND (`valid_from` IS NULL OR `valid_from` < '2026-11-23')
  AND `team_id` NOT IN (SELECT id FROM `teams` WHERE `name` = 'Schönberg F')
  AND (
    `field_id` IN (SELECT id FROM `fields` WHERE `name` = 'Kunstrasen FSG (Berliner Ring)')
    OR (`field_id` IN (SELECT id FROM `fields` WHERE `name` = 'Kunstrasen Italia') AND `quarter_mask` = 12
        AND `team_id` IN (SELECT t.id FROM `teams` t JOIN `clubs` c ON c.id = t.club_id WHERE c.short_name IN ('FSG', 'Gäste')))
  );
--> statement-breakpoint
INSERT INTO `training_slots` (`season_id`, `team_id`, `field_id`, `quarter_mask`, `weekday`, `start_time`, `end_time`, `kind`, `valid_from`, `valid_to`, `note`)
SELECT s.id, t.id, f.id, x.mask, x.wd, x.st, x.et, 'training', '2026-11-23', '2027-03-31', x.note
FROM (
  SELECT 1 AS wd, 'FSG F1' AS team, 'K' AS fld, 12 AS mask, '17:00' AS st, '18:30' AS et, NULL AS note
  UNION ALL SELECT 1, 'FSG F2', 'K', 3, '17:00', '18:30', NULL
  UNION ALL SELECT 1, 'FSG E2', 'I', 12, '17:00', '18:30', NULL
  UNION ALL SELECT 1, 'FSG B1/2', 'I', 12, '18:30', '20:00', NULL
  UNION ALL SELECT 1, 'Fehlheim Senioren', 'K', 3, '19:00', '21:00', NULL
  UNION ALL SELECT 1, 'Schwanheim Senioren', 'I', 12, '20:00', '21:30', NULL
  UNION ALL SELECT 2, 'FSG E1', 'K', 1, '17:00', '18:30', 'FSG-Plan: linkes Drittel'
  UNION ALL SELECT 2, 'FSG D1', 'K', 2, '17:00', '18:45', 'FSG-Plan: mittleres Drittel'
  UNION ALL SELECT 2, 'FSG C1', 'I', 12, '17:00', '19:00', NULL
  UNION ALL SELECT 2, 'FSG C2/B-Juniorinnen', 'K', 12, '17:00', '19:00', 'FSG-Plan: rechtes Drittel'
  UNION ALL SELECT 2, 'FSG Senioren 1', 'I', 12, '19:15', '21:00', NULL
  UNION ALL SELECT 2, 'FSG Senioren 2/3', 'K', 15, '19:15', '21:00', NULL
  UNION ALL SELECT 3, 'FSG F2', 'K', 1, '17:00', '18:30', 'FSG-Plan: linkes Drittel'
  UNION ALL SELECT 3, 'FSG E2', 'K', 12, '17:00', '18:30', 'FSG-Plan: rechtes Drittel'
  UNION ALL SELECT 3, 'Fehlheim F1/F2', 'K', 2, '17:00', '18:30', 'FSG-Plan: mittleres Drittel'
  UNION ALL SELECT 3, 'FSG D2/D3', 'I', 12, '17:00', '18:45', NULL
  UNION ALL SELECT 3, 'FSG B1/2', 'K', 3, '18:45', '20:30', NULL
  UNION ALL SELECT 3, 'Schwanheim Senioren', 'K', 12, '19:00', '21:00', NULL
  UNION ALL SELECT 4, 'FSG F1', 'K', 3, '17:00', '18:30', 'teilt sich K1 mit D1'
  UNION ALL SELECT 4, 'FSG D1', 'K', 3, '17:00', '18:30', 'teilt sich K1 mit F1'
  UNION ALL SELECT 4, 'FSG C1', 'K', 12, '17:00', '19:00', 'teilt sich K2 mit C2/B-Juniorinnen'
  UNION ALL SELECT 4, 'FSG C2/B-Juniorinnen', 'K', 12, '17:00', '19:00', 'teilt sich K2 mit C1'
  UNION ALL SELECT 4, 'FSG Senioren 1', 'I', 12, '19:15', '21:00', NULL
  UNION ALL SELECT 4, 'FSG Senioren 2/3', 'K', 15, '19:15', '21:00', NULL
  UNION ALL SELECT 5, 'SG Gronau F1', 'K', 3, '17:00', '18:30', NULL
  UNION ALL SELECT 5, 'FSG D2/D3', 'K', 12, '17:00', '18:45', NULL
  UNION ALL SELECT 5, 'FSG E1', 'I', 12, '17:00', '18:30', NULL
  UNION ALL SELECT 5, 'FSG AH', 'K', 15, '19:00', '21:30', NULL
) x
JOIN `teams` t ON t.name = x.team
JOIN `fields` f ON f.name = CASE x.fld WHEN 'K' THEN 'Kunstrasen FSG (Berliner Ring)' ELSE 'Kunstrasen Italia' END
JOIN `seasons` s ON s.start_date <= '2026-11-23' AND s.end_date >= '2027-03-31'
WHERE NOT EXISTS (SELECT 1 FROM `training_slots` z WHERE z.team_id = t.id AND z.field_id = f.id AND z.weekday = x.wd AND z.start_time = x.st AND z.valid_from = '2026-11-23');
