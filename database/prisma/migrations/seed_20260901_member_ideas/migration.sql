-- Saad Seed — member ideas, review workflow, and approved community highlights.

CREATE TABLE "saad_seeds" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(24) NOT NULL,
    "submitted_by_id" UUID NOT NULL,
    "reviewed_by_id" UUID,
    "title" VARCHAR(120) NOT NULL,
    "idea" VARCHAR(1000) NOT NULL,
    "category" VARCHAR(30) NOT NULL DEFAULT 'GENERAL',
    "status" VARCHAR(20) NOT NULL DEFAULT 'SUBMITTED',
    "moderator_note" VARCHAR(500),
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saad_seeds_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "saad_seeds_status_check" CHECK ("status" IN ('SUBMITTED', 'APPROVED', 'REJECTED')),
    CONSTRAINT "saad_seeds_category_check" CHECK ("category" IN ('GENERAL', 'QURAN', 'COMMUNITY', 'FAMILY', 'OTHER')),
    CONSTRAINT "saad_seeds_submitter_fkey" FOREIGN KEY ("submitted_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "saad_seeds_reviewer_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "saad_seeds_public_id_key" ON "saad_seeds"("public_id");
CREATE INDEX "idx_saad_seeds_submitter_created" ON "saad_seeds"("submitted_by_id", "created_at");
CREATE INDEX "idx_saad_seeds_status_created" ON "saad_seeds"("status", "created_at");
CREATE INDEX "idx_saad_seeds_category_status" ON "saad_seeds"("category", "status");
