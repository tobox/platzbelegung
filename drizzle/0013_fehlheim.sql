INSERT INTO `clubs` (`name`, `short_name`, `color`, `sort_order`)
SELECT 'VfR Fehlheim', 'Fehlheim', '#15803d', 5
WHERE NOT EXISTS (SELECT 1 FROM `clubs` WHERE `name` = 'VfR Fehlheim');
