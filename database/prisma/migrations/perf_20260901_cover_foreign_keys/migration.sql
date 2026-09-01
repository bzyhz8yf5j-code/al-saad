-- Production performance closeout: cover foreign-key columns reported by
-- Supabase's database linter. These indexes are additive and do not change
-- application behavior or referential actions.

CREATE INDEX IF NOT EXISTS "idx_abuse_reports_overturned_by"
  ON "abuse_reports" ("overturned_by_id");

CREATE INDEX IF NOT EXISTS "idx_family_invitations_inviter"
  ON "family_invitations" ("inviter_id");

CREATE INDEX IF NOT EXISTS "idx_family_wirds_creator"
  ON "family_wirds" ("creator_id");

CREATE INDEX IF NOT EXISTS "idx_quran_daily_wird_khatmah"
  ON "quran_daily_wird" ("khatmah_id");

CREATE INDEX IF NOT EXISTS "idx_quran_translation_entries_ayah_fk"
  ON "quran_translation_entries" ("surah_number", "ayah_number");

CREATE INDEX IF NOT EXISTS "idx_saad_seeds_reviewer"
  ON "saad_seeds" ("reviewed_by_id");
