-- Al-Saad DB-2.4
-- Lasting Light memorial profiles with protected photos and idempotent Fatiha reads.

CREATE TYPE "MemorialStatus" AS ENUM ('ACTIVE', 'HIDDEN');

CREATE TABLE "memorial_profiles" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "owner_id" UUID NOT NULL,
  "full_name" VARCHAR(200) NOT NULL,
  "death_date" DATE,
  "relationship" VARCHAR(100),
  "city" VARCHAR(100),
  "biography" VARCHAR(1500),
  "photo_file_id" UUID,
  "status" "MemorialStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "memorial_profiles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_memorial_full_name" CHECK (length(btrim("full_name")) BETWEEN 2 AND 200),
  CONSTRAINT "chk_memorial_biography" CHECK ("biography" IS NULL OR length(btrim("biography")) > 0)
);

CREATE UNIQUE INDEX "memorial_profiles_public_id_key"
  ON "memorial_profiles"("public_id");
CREATE INDEX "idx_memorial_profiles_feed"
  ON "memorial_profiles"("status", "created_at");
CREATE INDEX "idx_memorial_profiles_owner"
  ON "memorial_profiles"("owner_id", "created_at");
CREATE INDEX "idx_memorial_profiles_photo"
  ON "memorial_profiles"("photo_file_id");

ALTER TABLE "memorial_profiles"
  ADD CONSTRAINT "memorial_profiles_owner_id_fkey"
  FOREIGN KEY ("owner_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "memorial_profiles"
  ADD CONSTRAINT "memorial_profiles_photo_file_id_fkey"
  FOREIGN KEY ("photo_file_id") REFERENCES "stored_files"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "memorial_fatiha" (
  "memorial_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "memorial_fatiha_pkey" PRIMARY KEY ("memorial_id", "user_id")
);

CREATE INDEX "idx_memorial_fatiha_user_created"
  ON "memorial_fatiha"("user_id", "created_at");

ALTER TABLE "memorial_fatiha"
  ADD CONSTRAINT "memorial_fatiha_memorial_id_fkey"
  FOREIGN KEY ("memorial_id") REFERENCES "memorial_profiles"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "memorial_fatiha"
  ADD CONSTRAINT "memorial_fatiha_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
