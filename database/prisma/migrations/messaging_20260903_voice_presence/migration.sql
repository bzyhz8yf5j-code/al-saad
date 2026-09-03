-- Messaging presence and voice notes (2026-09-03)

ALTER TABLE "users"
  ADD COLUMN "show_online_status" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "last_seen_at" TIMESTAMPTZ(6);

CREATE INDEX "idx_users_last_seen_at" ON "users"("last_seen_at");

ALTER TABLE "direct_messages"
  ADD COLUMN "audio_file_id" UUID,
  ADD COLUMN "audio_duration_ms" INTEGER;

CREATE UNIQUE INDEX "direct_messages_audio_file_id_key"
  ON "direct_messages"("audio_file_id");

ALTER TABLE "direct_messages"
  ADD CONSTRAINT "direct_messages_audio_file_id_fkey"
  FOREIGN KEY ("audio_file_id") REFERENCES "stored_files"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "direct_messages"
  ADD CONSTRAINT "direct_messages_audio_duration_ms_check"
  CHECK ("audio_duration_ms" IS NULL OR ("audio_duration_ms" >= 0 AND "audio_duration_ms" <= 300000));
