INSERT INTO `teams` (`club_id`, `name`, `age_group`, `sort_order`)
SELECT c.id, 'Darmstadt 98 Fußballcamp', NULL, 900 FROM `clubs` c
WHERE c.name = 'TSV Auerbach' AND NOT EXISTS (SELECT 1 FROM `teams` t WHERE t.name = 'Darmstadt 98 Fußballcamp');
--> statement-breakpoint
INSERT INTO `bookings` (`date`, `start_time`, `end_time`, `field_id`, `quarter_mask`, `team_id`, `note`)
SELECT d.dt, '10:00', '15:30', f.id, CASE f.name WHEN 'Kunstrasen TSV (KR2)' THEN 3 ELSE 15 END, t.id, d.note
FROM (
  SELECT '2027-07-12' AS dt, 'Merck-Lilien-Sommercamp (doo.net/veranstaltung/241031)' AS note
  UNION ALL SELECT '2027-07-13', 'Merck-Lilien-Sommercamp (doo.net/veranstaltung/241031)'
  UNION ALL SELECT '2027-07-14', 'Merck-Lilien-Sommercamp (doo.net/veranstaltung/241031)'
  UNION ALL SELECT '2027-07-15', 'Merck-Lilien-Sommercamp (doo.net/veranstaltung/241031)'
  UNION ALL SELECT '2027-07-16', 'Merck-Lilien-Sommercamp (doo.net/veranstaltung/241031)'
  UNION ALL SELECT '2027-10-11', 'Merck-Lilien-Herbstcamp (doo.net/veranstaltung/241119)'
  UNION ALL SELECT '2027-10-12', 'Merck-Lilien-Herbstcamp (doo.net/veranstaltung/241119)'
  UNION ALL SELECT '2027-10-13', 'Merck-Lilien-Herbstcamp (doo.net/veranstaltung/241119)'
  UNION ALL SELECT '2027-10-14', 'Merck-Lilien-Herbstcamp (doo.net/veranstaltung/241119)'
  UNION ALL SELECT '2027-10-15', 'Merck-Lilien-Herbstcamp (doo.net/veranstaltung/241119)'
) d
JOIN `fields` f ON f.name IN ('Kunstrasen TSV (KR2)', 'Kleinspielfeld TSV (F5KR)')
JOIN `teams` t ON t.name = 'Darmstadt 98 Fußballcamp'
WHERE NOT EXISTS (SELECT 1 FROM `bookings` b WHERE b.date = d.dt AND b.field_id = f.id AND b.team_id = t.id);
