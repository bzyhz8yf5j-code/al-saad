-- Cover live-audio signaling foreign keys with leading-column indexes.
-- Supabase's production advisor flagged sender_id and target_user_id as
-- unindexed FKs. These indexes also support cleanup/member-scoped lookups
-- without changing the existing session-target index used by signal polling.

CREATE INDEX IF NOT EXISTS "idx_group_live_signals_sender"
  ON "member_group_live_signals" ("sender_id");

CREATE INDEX IF NOT EXISTS "idx_group_live_signals_target_user"
  ON "member_group_live_signals" ("target_user_id");
