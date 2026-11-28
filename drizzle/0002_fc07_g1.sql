-- FC07 G heißt jetzt FC07 G1
UPDATE `teams` SET `name` = 'FC07 G1' WHERE `name` = 'FC07 G' AND `club_id` = (SELECT `id` FROM `clubs` WHERE `name` = 'FC 07 Bensheim') AND NOT EXISTS (SELECT 1 FROM `teams` t2 WHERE t2.`name` = 'FC07 G1' AND t2.`club_id` = `teams`.`club_id`);
