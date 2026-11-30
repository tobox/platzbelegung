INSERT INTO `venues` (`name`, `address`, `sort_order`)
SELECT 'Hallen', NULL, 9 WHERE NOT EXISTS (SELECT 1 FROM `venues` WHERE `name` = 'Hallen');
--> statement-breakpoint
INSERT INTO `fields` (`venue_id`, `name`, `surface`, `division`, `sort_order`)
SELECT v.id, x.name, 'Halle', 1, x.so FROM `venues` v,
  (SELECT 'TSV-Halle (GGEW)' AS name, 1 AS so UNION ALL SELECT 'Schillerschule', 2 UNION ALL SELECT 'Goetheschule', 3 UNION ALL SELECT 'Hemsbergschule', 4) x
WHERE v.name = 'Hallen' AND NOT EXISTS (SELECT 1 FROM `fields` f WHERE f.name = x.name);
--> statement-breakpoint
INSERT INTO `training_slots` (`season_id`, `team_id`, `field_id`, `quarter_mask`, `weekday`, `start_time`, `end_time`, `kind`, `valid_from`, `valid_to`, `note`)
SELECT s.id, t.id, f.id, 15, x.wd, x.st, x.et, 'training', '2026-11-01', '2027-03-31', 'Hallenzeit Winter'
FROM (
  SELECT 'Schillerschule' AS hall, 'TSV F1' AS team, 6 AS wd, '09:30' AS st, '10:45' AS et
  UNION ALL SELECT 'Schillerschule', 'TSV Mä F', 6, '10:45', '12:00'
  UNION ALL SELECT 'Schillerschule', 'TSV E1', 6, '12:00', '13:30'
  UNION ALL SELECT 'Goetheschule', 'JFV D1', 6, '11:00', '12:30'
  UNION ALL SELECT 'Goetheschule', 'TSV E2', 6, '12:30', '14:00'
  UNION ALL SELECT 'Goetheschule', 'JFV D2', 6, '14:00', '15:30'
  UNION ALL SELECT 'Goetheschule', 'JFV D3', 6, '15:30', '17:00'
  UNION ALL SELECT 'Hemsbergschule', 'TSV F2/3', 6, '09:00', '10:30'
  UNION ALL SELECT 'Hemsbergschule', 'TSV F4', 6, '10:30', '12:00'
  UNION ALL SELECT 'TSV-Halle (GGEW)', 'TSV Bambini', 6, '08:00', '09:00'
  UNION ALL SELECT 'TSV-Halle (GGEW)', 'TSV G2', 6, '09:00', '10:00'
  UNION ALL SELECT 'TSV-Halle (GGEW)', 'TSV G1', 6, '10:00', '11:00'
  UNION ALL SELECT 'TSV-Halle (GGEW)', 'TSV Mä C/D', 7, '10:00', '13:00'
) x
JOIN `fields` f ON f.name = x.hall
JOIN `teams` t ON t.name = x.team
JOIN `seasons` s ON s.start_date <= '2026-11-01' AND s.end_date >= '2027-03-31'
WHERE NOT EXISTS (SELECT 1 FROM `training_slots` z WHERE z.team_id = t.id AND z.field_id = f.id AND z.weekday = x.wd AND z.start_time = x.st);
