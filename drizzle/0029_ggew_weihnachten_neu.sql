-- GGEW-Halle Weihnachtsferien 21.12.2026–12.01.2027: neuer Hallenplan (Stand 14.12.2026) ersetzt die Sonderbelegung aus 0022.
-- Nur die Einträge des Sonderplans werden ersetzt; von Hand angelegte Buchungen bleiben stehen.
DELETE FROM `bookings`
WHERE `field_id` = (SELECT id FROM `fields` WHERE `name` = 'TSV-Halle (GGEW)')
  AND `date` BETWEEN '2026-12-21' AND '2027-01-12'
  AND `note` LIKE 'Weihnachtsferien-Sonderplan%';
--> statement-breakpoint
INSERT INTO `bookings` (`date`, `start_time`, `end_time`, `field_id`, `quarter_mask`, `team_id`, `note`)
SELECT x.d, x.st, x.et, f.id, x.mask, t.id, x.note FROM (
  SELECT '2026-12-21' AS d, '08:00' AS st, '22:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2026-12-22' AS d, '08:00' AS st, '22:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2026-12-23' AS d, '09:30' AS st, '11:00' AS et, 'JFV D1' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2026-12-23' AS d, '12:00' AS st, '14:30' AS et, 'TSV E1' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): reserviert' AS note
  UNION ALL SELECT '2026-12-23' AS d, '16:00' AS st, '18:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2026-12-23' AS d, '18:00' AS st, '20:00' AS et, 'JFV B1' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2026-12-23' AS d, '20:00' AS st, '22:00' AS et, 'JFV A1' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): reserviert' AS note
  UNION ALL SELECT '2026-12-26' AS d, '09:00' AS st, '11:00' AS et, 'TSV G1' AS team, 3 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): G1 & G2' AS note
  UNION ALL SELECT '2026-12-26' AS d, '09:00' AS st, '11:00' AS et, 'TSV G2' AS team, 12 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): G1 & G2' AS note
  UNION ALL SELECT '2026-12-26' AS d, '15:30' AS st, '17:00' AS et, 'TSV E2' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2026-12-26' AS d, '18:00' AS st, '20:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2026-12-27' AS d, '11:00' AS st, '13:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2026-12-27' AS d, '13:00' AS st, '16:00' AS et, 'JFV C2' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2026-12-27' AS d, '19:00' AS st, '22:00' AS et, 'Soma TSV' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2026-12-28' AS d, '11:00' AS st, '13:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2026-12-28' AS d, '19:30' AS st, '22:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2026-12-29' AS d, '08:00' AS st, '09:30' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2026-12-29' AS d, '16:00' AS st, '18:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2026-12-30' AS d, '19:30' AS st, '22:00' AS et, 'Soma TSV' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-01' AS d, '18:00' AS st, '20:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-02' AS d, '09:00' AS st, '11:00' AS et, 'TSV G1' AS team, 3 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): G1 & G2' AS note
  UNION ALL SELECT '2027-01-02' AS d, '09:00' AS st, '11:00' AS et, 'TSV G2' AS team, 12 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): G1 & G2' AS note
  UNION ALL SELECT '2027-01-02' AS d, '11:00' AS st, '12:30' AS et, 'TSV F4' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-02' AS d, '15:30' AS st, '17:00' AS et, 'TSV E2' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-03' AS d, '10:00' AS st, '11:30' AS et, 'TSV F2/3' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-04' AS d, '10:30' AS st, '12:00' AS et, 'JFV D2' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-04' AS d, '18:00' AS st, '22:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-05' AS d, '08:00' AS st, '09:30' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-05' AS d, '18:00' AS st, '22:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-06' AS d, '10:00' AS st, '13:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-06' AS d, '16:00' AS st, '22:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-07' AS d, '08:00' AS st, '09:30' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-07' AS d, '10:30' AS st, '12:00' AS et, 'JFV D2' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-07' AS d, '14:30' AS st, '16:00' AS et, 'TSV F2/3' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-07' AS d, '16:00' AS st, '22:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-08' AS d, '16:00' AS st, '22:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-09' AS d, '09:00' AS st, '11:00' AS et, 'TSV G1' AS team, 3 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): G1 & G2' AS note
  UNION ALL SELECT '2027-01-09' AS d, '09:00' AS st, '11:00' AS et, 'TSV G2' AS team, 12 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): G1 & G2' AS note
  UNION ALL SELECT '2027-01-09' AS d, '11:00' AS st, '12:30' AS et, 'TSV F4' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-09' AS d, '12:30' AS st, '14:00' AS et, 'JFV D3' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-09' AS d, '15:30' AS st, '17:00' AS et, 'TSV E2' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-09' AS d, '19:30' AS st, '22:00' AS et, 'Soma TSV' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026)' AS note
  UNION ALL SELECT '2027-01-11' AS d, '19:00' AS st, '22:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-12' AS d, '08:00' AS st, '09:30' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
  UNION ALL SELECT '2027-01-12' AS d, '18:00' AS st, '22:00' AS et, 'Fremdbelegung' AS team, 15 AS mask, 'Weihnachtsferien-Sonderplan (Stand 14.12.2026): fremd belegt' AS note
) x
JOIN `teams` t ON t.name = x.team
JOIN `fields` f ON f.name = 'TSV-Halle (GGEW)';
