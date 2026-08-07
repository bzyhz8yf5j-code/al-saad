-- Al-Saad DB-1.2
-- Profile avatar ownership and replacement lifecycle

ALTER TABLE "user_profiles"
  ADD COLUMN "avatar_file_id" UUID;

CREATE UNIQUE INDEX "user_profiles_avatar_file_id_key"
  ON "user_profiles"("avatar_file_id");

CREATE INDEX "idx_user_profiles_avatar_file"
  ON "user_profiles"("avatar_file_id");

ALTER TABLE "user_profiles"
  ADD CONSTRAINT "user_profiles_avatar_file_id_fkey"
  FOREIGN KEY ("avatar_file_id")
  REFERENCES "stored_files"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;
