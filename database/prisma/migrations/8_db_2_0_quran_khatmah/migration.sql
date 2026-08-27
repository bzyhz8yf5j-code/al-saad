-- CreateEnum
CREATE TYPE "QuranKhatmahStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "QuranWirdUnit" AS ENUM ('AYAH', 'PAGE', 'HIZB', 'JUZ');

-- CreateTable
CREATE TABLE "quran_khatmah" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "title" VARCHAR(150),
    "status" "QuranKhatmahStatus" NOT NULL DEFAULT 'ACTIVE',
    "start_date" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "target_end_date" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "current_surah" SMALLINT NOT NULL DEFAULT 1,
    "current_ayah" SMALLINT NOT NULL DEFAULT 1,
    "current_page" SMALLINT NOT NULL DEFAULT 1,
    "progress_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_khatmah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_khatmah_progress" (
    "id" UUID NOT NULL,
    "khatmah_id" UUID NOT NULL,
    "surah_number" SMALLINT NOT NULL,
    "from_ayah" SMALLINT NOT NULL,
    "to_ayah" SMALLINT NOT NULL,
    "from_page" SMALLINT,
    "to_page" SMALLINT,
    "read_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "quran_khatmah_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_daily_wird" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "khatmah_id" UUID,
    "unit" "QuranWirdUnit" NOT NULL,
    "target_amount" INTEGER NOT NULL,
    "completed_amount" INTEGER NOT NULL DEFAULT 0,
    "target_date" DATE NOT NULL,
    "completed_at" TIMESTAMPTZ(6),
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_daily_wird_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "quran_khatmah_public_id_key" ON "quran_khatmah"("public_id");

-- CreateIndex
CREATE INDEX "idx_quran_khatmah_user_status" ON "quran_khatmah"("user_id", "status");

-- CreateIndex
CREATE INDEX "idx_quran_khatmah_target_end" ON "quran_khatmah"("target_end_date");

-- CreateIndex
CREATE INDEX "idx_quran_khatmah_progress" ON "quran_khatmah_progress"("khatmah_id", "read_at");

-- CreateIndex
CREATE INDEX "idx_quran_khatmah_progress_surah" ON "quran_khatmah_progress"("surah_number");

-- CreateIndex
CREATE UNIQUE INDEX "quran_daily_wird_public_id_key" ON "quran_daily_wird"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_quran_daily_wird_user_date" ON "quran_daily_wird"("user_id", "target_date");

-- CreateIndex
CREATE INDEX "idx_quran_daily_wird_status" ON "quran_daily_wird"("is_completed", "target_date");

-- AddForeignKey
ALTER TABLE "quran_khatmah_progress" ADD CONSTRAINT "quran_khatmah_progress_khatmah_id_fkey" FOREIGN KEY ("khatmah_id") REFERENCES "quran_khatmah"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_daily_wird" ADD CONSTRAINT "quran_daily_wird_khatmah_id_fkey" FOREIGN KEY ("khatmah_id") REFERENCES "quran_khatmah"("id") ON DELETE SET NULL ON UPDATE CASCADE;
