-- Konto: Geburtsdatum und Anschrift für die Bestätigung zum erweiterten Führungszeugnis (nicht im Änderungsprotokoll)
ALTER TABLE `users` ADD `birth_date` text;
--> statement-breakpoint
ALTER TABLE `users` ADD `street` text;
--> statement-breakpoint
ALTER TABLE `users` ADD `postal_code` text;
--> statement-breakpoint
ALTER TABLE `users` ADD `city` text;
