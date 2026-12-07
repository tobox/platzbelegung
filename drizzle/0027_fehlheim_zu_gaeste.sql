-- Fehlheim-Teams (Winterlösung) wie alle anderen Gastteams unter „Gäste“ führen
UPDATE `teams` SET `club_id` = (SELECT `id` FROM `clubs` WHERE `short_name` = 'Gäste')
WHERE `club_id` = (SELECT `id` FROM `clubs` WHERE `short_name` = 'Fehlheim')
  AND EXISTS (SELECT 1 FROM `clubs` WHERE `short_name` = 'Gäste');
