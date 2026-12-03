-- „FC07 F1+2“ aufteilen: F1 und F2 je ein Viertel der bisherigen Hälfte
INSERT INTO `training_slots` (`season_id`, `team_id`, `field_id`, `quarter_mask`, `weekday`, `start_time`, `end_time`, `kind`, `valid_from`, `valid_to`, `note`)
SELECT s.`season_id`, t.id,
  s.`field_id`,
  CASE WHEN x.n = 1 THEN (CASE s.`quarter_mask` WHEN 12 THEN 4 WHEN 3 THEN 1 ELSE s.`quarter_mask` END)
       ELSE (CASE s.`quarter_mask` WHEN 12 THEN 8 WHEN 3 THEN 2 ELSE s.`quarter_mask` END) END,
  s.`weekday`, s.`start_time`, s.`end_time`, s.`kind`, s.`valid_from`, s.`valid_to`, s.`note`
FROM `training_slots` s
JOIN (SELECT 1 AS n, 'FC07 F1' AS name UNION ALL SELECT 2, 'FC07 F2') x
JOIN `teams` t ON t.name = x.name
WHERE s.`team_id` IN (SELECT id FROM `teams` WHERE `name` = 'FC07 F1+2');
--> statement-breakpoint
DELETE FROM `training_slots` WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` IN ('FC07 F1+2', 'B1 / Aktive FC07'));
--> statement-breakpoint
DELETE FROM `team_trainers` WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` IN ('FC07 F1+2', 'B1 / Aktive FC07'));
--> statement-breakpoint
UPDATE `bookings` SET `team_id` = (SELECT id FROM `teams` WHERE `name` = 'FC07 F1') WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` = 'FC07 F1+2');
--> statement-breakpoint
UPDATE `matches` SET `team_id` = NULL WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` IN ('FC07 F1+2', 'B1 / Aktive FC07'));
--> statement-breakpoint
DELETE FROM `bookings` WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` = 'B1 / Aktive FC07');
--> statement-breakpoint
UPDATE `reservations` SET `team_id` = NULL WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` IN ('FC07 F1+2', 'B1 / Aktive FC07'));
--> statement-breakpoint
DELETE FROM `teams` WHERE `name` IN ('FC07 F1+2', 'B1 / Aktive FC07');
