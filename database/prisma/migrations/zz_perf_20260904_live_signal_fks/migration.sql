-- Cover live-audio signaling foreign keys with leading-column indexes.
-- This migration intentionally sorts after zz_db_2_3_majalis_live_audio,
-- which creates member_group_live_signals in a fresh database migration chain.
-- Supabase Production advisor flagged sender_id and target_user_id as
-- unindexed foreign keys.

CREATE INDEX IF NOT EXISTS "idx_group_live_signals_sender"
  ON "member_group_live_signals" ("sender_id");

CREATE INDEX IF NOT EXISTS "idx_group_live_signals_target_user"
  ON "member_group_live_signals" ("target_user_id");
