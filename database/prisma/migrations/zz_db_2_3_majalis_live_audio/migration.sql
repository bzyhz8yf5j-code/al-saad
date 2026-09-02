CREATE TYPE "MemberGroupLiveSessionStatus" AS ENUM ('LIVE', 'ENDED');
CREATE TYPE "MemberGroupLiveSignalKind" AS ENUM ('OFFER', 'ANSWER', 'ICE_CANDIDATE');

CREATE TABLE "member_group_live_sessions" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(21) NOT NULL,
  "group_id" UUID NOT NULL,
  "host_id" UUID NOT NULL,
  "status" "MemberGroupLiveSessionStatus" NOT NULL DEFAULT 'LIVE',
  "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ended_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "member_group_live_sessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "member_group_live_sessions_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "member_groups"("id") ON DELETE CASCADE,
  CONSTRAINT "member_group_live_sessions_host_id_fkey" FOREIGN KEY ("host_id") REFERENCES "users"("id") ON DELETE CASCADE
);

CREATE TABLE "member_group_live_participants" (
  "session_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "left_at" TIMESTAMPTZ(6),
  "last_seen_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "member_group_live_participants_pkey" PRIMARY KEY ("session_id", "user_id"),
  CONSTRAINT "member_group_live_participants_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "member_group_live_sessions"("id") ON DELETE CASCADE,
  CONSTRAINT "member_group_live_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
);

CREATE TABLE "member_group_live_signals" (
  "id" BIGSERIAL NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "session_id" UUID NOT NULL,
  "sender_id" UUID NOT NULL,
  "target_user_id" UUID NOT NULL,
  "kind" "MemberGroupLiveSignalKind" NOT NULL,
  "payload" JSONB NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "member_group_live_signals_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "member_group_live_signals_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "member_group_live_sessions"("id") ON DELETE CASCADE,
  CONSTRAINT "member_group_live_signals_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE,
  CONSTRAINT "member_group_live_signals_target_user_id_fkey" FOREIGN KEY ("target_user_id") REFERENCES "users"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "member_group_live_sessions_public_id_key" ON "member_group_live_sessions"("public_id");
CREATE INDEX "idx_group_live_sessions_active" ON "member_group_live_sessions"("group_id", "status", "started_at");
CREATE INDEX "idx_group_live_sessions_host" ON "member_group_live_sessions"("host_id", "started_at");
CREATE INDEX "idx_group_live_participants_active" ON "member_group_live_participants"("session_id", "left_at", "last_seen_at");
CREATE INDEX "idx_group_live_participants_user" ON "member_group_live_participants"("user_id", "joined_at");
CREATE UNIQUE INDEX "member_group_live_signals_public_id_key" ON "member_group_live_signals"("public_id");
CREATE INDEX "idx_group_live_signals_target" ON "member_group_live_signals"("session_id", "target_user_id", "created_at");
CREATE INDEX "idx_group_live_signals_session" ON "member_group_live_signals"("session_id", "created_at");
