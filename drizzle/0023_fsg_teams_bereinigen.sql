-- alte FSG-Teams ohne Trainingszeiten löschen
DELETE FROM `training_slots` WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` IN ('FSG Senioren', 'Spielbetrieb FSG'));
--> statement-breakpoint
DELETE FROM `team_trainers` WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` IN ('FSG Senioren', 'Spielbetrieb FSG'));
--> statement-breakpoint
DELETE FROM `bookings` WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` IN ('FSG Senioren', 'Spielbetrieb FSG'));
--> statement-breakpoint
UPDATE `matches` SET `team_id` = NULL WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` IN ('FSG Senioren', 'Spielbetrieb FSG'));
--> statement-breakpoint
UPDATE `reservations` SET `team_id` = NULL WHERE `team_id` IN (SELECT id FROM `teams` WHERE `name` IN ('FSG Senioren', 'Spielbetrieb FSG'));
--> statement-breakpoint
DELETE FROM `teams` WHERE `name` IN ('FSG Senioren', 'Spielbetrieb FSG');
--> statement-breakpoint
-- „FSG Senioren 2/3“ aufteilen in „FSG Senioren 2“ und „FSG Senioren 3“ (je eigene fussball.de-Mannschaft)
UPDATE `teams` SET `name` = 'FSG Senioren 2'
WHERE `name` = 'FSG Senioren 2/3' AND NOT EXISTS (SELECT 1 FROM `teams` WHERE `name` = 'FSG Senioren 2');
--> statement-breakpoint
INSERT INTO `teams` (`club_id`, `name`, `age_group`, `sort_order`)
SELECT `club_id`, 'FSG Senioren 3', `age_group`, `sort_order` + 1 FROM `teams`
WHERE `name` = 'FSG Senioren 2' AND NOT EXISTS (SELECT 1 FROM `teams` WHERE `name` = 'FSG Senioren 3');
--> statement-breakpoint
UPDATE `teams` SET `sort_order` = `sort_order` + 1
WHERE `club_id` = (SELECT club_id FROM `teams` WHERE `name` = 'FSG Senioren 3')
  AND `sort_order` >= (SELECT sort_order FROM `teams` WHERE `name` = 'FSG Senioren 3') AND `name` <> 'FSG Senioren 3';
--> statement-breakpoint
-- gemeinsames Training: Senioren 2 linke Hälfte (K1), Senioren 3 rechte Hälfte (K2)
INSERT INTO `training_slots` (`season_id`, `team_id`, `field_id`, `quarter_mask`, `weekday`, `start_time`, `end_time`, `kind`, `valid_from`, `valid_to`, `note`)
SELECT s.`season_id`, (SELECT id FROM `teams` WHERE `name` = 'FSG Senioren 3'), s.`field_id`, 12, s.`weekday`, s.`start_time`, s.`end_time`, s.`kind`, s.`valid_from`, s.`valid_to`, 'gemeinsam mit Senioren 2 (ganzer Platz)'
FROM `training_slots` s
WHERE s.`team_id` = (SELECT id FROM `teams` WHERE `name` = 'FSG Senioren 2') AND s.`quarter_mask` = 15
  AND NOT EXISTS (SELECT 1 FROM `training_slots` z WHERE z.team_id = (SELECT id FROM `teams` WHERE `name` = 'FSG Senioren 3'));
--> statement-breakpoint
UPDATE `training_slots` SET `quarter_mask` = 3, `note` = 'gemeinsam mit Senioren 3 (ganzer Platz)'
WHERE `team_id` = (SELECT id FROM `teams` WHERE `name` = 'FSG Senioren 2') AND `quarter_mask` = 15;
