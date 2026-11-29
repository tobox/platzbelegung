-- Übungswiese gehört zur Sportstätte Weiherhaus (hinter den übrigen Plätzen)
UPDATE `fields` SET `venue_id` = (SELECT `id` FROM `venues` WHERE `name` = 'Weiherhaus'), `sort_order` = 5
  WHERE `name` = 'Übungswiese' AND EXISTS (SELECT 1 FROM `venues` WHERE `name` = 'Weiherhaus');--> statement-breakpoint
-- leere Sportstätte „Übungswiese“ entfernen (nur wenn keine Plätze mehr daran hängen)
DELETE FROM `venues` WHERE `name` = 'Übungswiese' AND NOT EXISTS (SELECT 1 FROM `fields` f WHERE f.`venue_id` = `venues`.`id`);
