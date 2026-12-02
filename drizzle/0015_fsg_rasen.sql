INSERT INTO `fields` (`venue_id`, `name`, `surface`, `division`, `sort_order`)
SELECT v.id, 'Rasen FSG (RP1)', 'Rasen', 4, 12 FROM `venues` v
WHERE v.name = 'Berliner Ring' AND NOT EXISTS (SELECT 1 FROM `fields` f WHERE f.name = 'Rasen FSG (RP1)');
--> statement-breakpoint
UPDATE `fields` SET `division` = 4 WHERE `name` = 'Kunstrasen FSG (Berliner Ring)';
--> statement-breakpoint
INSERT INTO `venue_mappings` (`venue_key`, `venue_text`, `field_id`)
SELECT 'rp1 bensheim (berliner ring), berliner ring 114, 64625 bensheim',
       'Rasenplatz, RP1 Bensheim (Berliner Ring), Berliner Ring 114, 64625 Bensheim', f.id
FROM `fields` f WHERE f.name = 'Rasen FSG (RP1)'
ON CONFLICT (`venue_key`) DO UPDATE SET `field_id` = excluded.`field_id` WHERE `venue_mappings`.`field_id` IS NULL AND `venue_mappings`.`ignore` = 0;
--> statement-breakpoint
INSERT INTO `fields` (`venue_id`, `name`, `surface`, `division`, `sort_order`)
SELECT v.id, 'Trainingsrasen FSG', 'Rasen', 4, 13 FROM `venues` v
WHERE v.name = 'Berliner Ring' AND NOT EXISTS (SELECT 1 FROM `fields` f WHERE f.name = 'Trainingsrasen FSG');
