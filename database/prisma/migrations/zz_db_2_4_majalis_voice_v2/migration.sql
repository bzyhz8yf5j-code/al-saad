-- Al-Saad DB-2.4 — Majalis Voice V2
-- Extends the existing live-session tables in-place so V1 signaling remains compatible.
-- Archived sessions remain ENDED and are distinguished by archived_at/archive_reason.

DO $$ BEGIN
  CREATE TYPE "MemberGroupLiveParticipantRole" AS ENUM ('LISTENER', 'SPEAKER', 'MODERATOR', 'HOST', 'SAAD_ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "MemberGroupLiveMicState" AS ENUM ('MUTED', 'UNMUTED', 'FORCED_MUTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "member_group_live_sessions"
  ADD COLUMN IF NOT EXISTS "archived_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "archive_reason" VARCHAR(500);

ALTER TABLE "member_group_live_participants"
  ADD COLUMN IF NOT EXISTS "role" "MemberGroupLiveParticipantRole" NOT NULL DEFAULT 'LISTENER',
  ADD COLUMN IF NOT EXISTS "mic_state" "MemberGroupLiveMicState" NOT NULL DEFAULT 'MUTED',
  ADD COLUMN IF NOT EXISTS "hand_raised_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "promoted_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "kicked_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "banned_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "ban_reason" VARCHAR(500);

-- Existing active hosts become HOST; existing group moderators become MODERATOR.
UPDATE "member_group_live_participants" p
SET "role" = 'HOST'
FROM "member_group_live_sessions" s
WHERE p."session_id" = s."id" AND p."user_id" = s."host_id";

UPDATE "member_group_live_participants" p
SET "role" = 'MODERATOR'
FROM "member_group_live_sessions" s
JOIN "member_group_memberships" m ON m."group_id" = s."group_id"
WHERE p."session_id" = s."id"
  AND p."user_id" = m."user_id"
  AND m."role" = 'MODERATOR'
  AND p."role" <> 'HOST';

CREATE INDEX IF NOT EXISTS "idx_group_live_sessions_archive"
  ON "member_group_live_sessions"("status", "archived_at");
CREATE INDEX IF NOT EXISTS "idx_group_live_participants_role"
  ON "member_group_live_participants"("session_id", "role", "left_at");
CREATE INDEX IF NOT EXISTS "idx_group_live_participants_queue"
  ON "member_group_live_participants"("session_id", "hand_raised_at");
CREATE INDEX IF NOT EXISTS "idx_group_live_participants_ban"
  ON "member_group_live_participants"("session_id", "banned_at");
