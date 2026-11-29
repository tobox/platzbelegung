-- fussball.de-Mannschaften für Teams, die nicht automatisch zugeordnet werden können
UPDATE `teams` SET `fussball_de_team_id` = '011MICVMN0000000VTVG0001VTR8C1K7' WHERE `name` = 'Aktive TSV1' AND `fussball_de_team_id` IS NULL;--> statement-breakpoint
UPDATE `teams` SET `fussball_de_team_id` = '011MIA9GTC000000VTVG0001VTR8C1K7' WHERE `name` = 'Aktive TSV2' AND `fussball_de_team_id` IS NULL;--> statement-breakpoint
UPDATE `teams` SET `fussball_de_team_id` = '02IIPSKK8O000000VS5489B1VSO9MMK0' WHERE `name` = 'TSV Mä B' AND `fussball_de_team_id` IS NULL;
