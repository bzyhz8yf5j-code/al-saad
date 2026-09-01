-- Saad Seed is created by seed_20260901_member_ideas, which sorts after the
-- earlier performance closeout migration. Keep this FK index in a migration
-- that is guaranteed to run after the table exists.

CREATE INDEX IF NOT EXISTS "idx_saad_seeds_reviewer"
  ON "saad_seeds" ("reviewed_by_id");
