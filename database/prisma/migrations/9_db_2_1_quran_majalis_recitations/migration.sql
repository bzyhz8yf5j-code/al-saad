-- Al-Saad DB-2.1
-- Quran council specialization, audience-safe discovery, and supervised audio recitations.

CREATE TYPE "MemberGroupKind" AS ENUM (
  'QURAN_MEMORIZATION',
  'QURAN_RECITATION',
  'QURAN_TAFSIR'
);
CREATE TYPE "MemberGroupAudience" AS ENUM ('MEN', 'WOMEN');
CREATE TYPE "MemberGroupJoinMode" AS ENUM ('INVITE_ONLY', 'OPEN');
CREATE TYPE "MemberGroupRecitationStatus" AS ENUM (
  'SUBMITTED',
  'APPROVED',
  'NEEDS_RETRY'
);

ALTER TABLE "member_groups"
  ADD COLUMN "kind" "MemberGroupKind" NOT NULL DEFAULT 'QURAN_MEMORIZATION',
  ADD COLUMN "audience" "MemberGroupAudience",
  ADD COLUMN "join_mode" "MemberGroupJoinMode" NOT NULL DEFAULT 'INVITE_ONLY',
  ADD COLUMN "capacity" INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN "schedule_label" VARCHAR(150);

UPDATE "member_groups" AS g
SET "audience" = CASE
  WHEN p."gender" = 'FEMALE' THEN 'WOMEN'::"MemberGroupAudience"
  ELSE 'MEN'::"MemberGroupAudience"
END
FROM "users" AS u
LEFT JOIN "user_profiles" AS p ON p."user_id" = u."id"
WHERE g."owner_id" = u."id";

ALTER TABLE "member_groups"
  ALTER COLUMN "audience" SET NOT NULL,
  ADD CONSTRAINT "chk_member_group_capacity" CHECK ("capacity" BETWEEN 2 AND 100);

CREATE INDEX "idx_member_groups_discovery"
  ON "member_groups"("status", "join_mode", "audience", "created_at");

CREATE TABLE "member_group_recitations" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "group_id" UUID NOT NULL,
  "submitter_id" UUID NOT NULL,
  "audio_file_id" UUID NOT NULL,
  "title" VARCHAR(150) NOT NULL,
  "surah_number" SMALLINT,
  "from_ayah" SMALLINT,
  "to_ayah" SMALLINT,
  "status" "MemberGroupRecitationStatus" NOT NULL DEFAULT 'SUBMITTED',
  "supervisor_id" UUID,
  "review_note" VARCHAR(1000),
  "reviewed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "member_group_recitations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_group_recitation_title" CHECK (length(btrim("title")) BETWEEN 2 AND 150),
  CONSTRAINT "chk_group_recitation_surah" CHECK ("surah_number" IS NULL OR "surah_number" BETWEEN 1 AND 114),
  CONSTRAINT "chk_group_recitation_ayahs" CHECK (
    ("from_ayah" IS NULL AND "to_ayah" IS NULL)
    OR ("from_ayah" >= 1 AND "to_ayah" >= "from_ayah")
  )
);

CREATE UNIQUE INDEX "member_group_recitations_public_id_key"
  ON "member_group_recitations"("public_id");
CREATE UNIQUE INDEX "member_group_recitations_audio_file_id_key"
  ON "member_group_recitations"("audio_file_id");
CREATE INDEX "idx_group_recitations_group_created"
  ON "member_group_recitations"("group_id", "created_at");
CREATE INDEX "idx_group_recitations_submitter_created"
  ON "member_group_recitations"("submitter_id", "created_at");
CREATE INDEX "idx_group_recitations_status"
  ON "member_group_recitations"("group_id", "status", "created_at");
CREATE INDEX "idx_group_recitations_supervisor"
  ON "member_group_recitations"("supervisor_id", "reviewed_at");

ALTER TABLE "member_group_recitations"
  ADD CONSTRAINT "member_group_recitations_group_id_fkey"
  FOREIGN KEY ("group_id") REFERENCES "member_groups"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "member_group_recitations"
  ADD CONSTRAINT "member_group_recitations_submitter_id_fkey"
  FOREIGN KEY ("submitter_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "member_group_recitations"
  ADD CONSTRAINT "member_group_recitations_audio_file_id_fkey"
  FOREIGN KEY ("audio_file_id") REFERENCES "stored_files"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "member_group_recitations"
  ADD CONSTRAINT "member_group_recitations_supervisor_id_fkey"
  FOREIGN KEY ("supervisor_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
