-- FSG Donnerstag 17:00: vier Teams mit je 1/4 Platz (FSG-Plan) statt je zwei Teams auf derselben Hälfte
UPDATE `training_slots` SET `quarter_mask` = CASE (SELECT name FROM `teams` WHERE id = `training_slots`.`team_id`)
    WHEN 'FSG F1' THEN 1 WHEN 'FSG D1' THEN 2 WHEN 'FSG C1' THEN 4 WHEN 'FSG C2/B-Juniorinnen' THEN 8 END,
  `note` = NULL
WHERE `weekday` = 4 AND `start_time` = '17:00' AND `valid_from` = '2026-11-23'
  AND `field_id` IN (SELECT id FROM `fields` WHERE `name` = 'Kunstrasen FSG (Berliner Ring)')
  AND `team_id` IN (SELECT id FROM `teams` WHERE `name` IN ('FSG F1', 'FSG D1', 'FSG C1', 'FSG C2/B-Juniorinnen'));
