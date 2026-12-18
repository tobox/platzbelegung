-- Haupttrainer je Team; alle anderen zugeordneten Trainer sind Cotrainer.
-- Gilt nur, solange der Trainer dem Team noch zugeordnet ist (siehe src/lib/headTrainer.ts).
ALTER TABLE `teams` ADD `head_trainer_id` integer REFERENCES users(id) ON DELETE SET NULL;
