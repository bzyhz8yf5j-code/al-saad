-- Al-Saad DB-2.2
-- Private and member-visible prayer requests, idempotent prayers, and moderation targets.

CREATE TYPE "DuaRequestCategory" AS ENUM (
  'GENERAL',
  'HEALTH',
  'RELIEF',
  'FAMILY',
  'GUIDANCE',
  'PROVISION',
  'OTHER'
);
CREATE TYPE "DuaRequestVisibility" AS ENUM ('MEMBERS', 'PRIVATE');
CREATE TYPE "DuaRequestStatus" AS ENUM ('OPEN', 'ANSWERED', 'CLOSED', 'REMOVED');
ALTER TYPE "AbuseReportTargetType" ADD VALUE 'DUA_REQUEST';

CREATE TABLE "dua_requests" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "author_id" UUID NOT NULL,
  "category" "DuaRequestCategory" NOT NULL DEFAULT 'GENERAL',
  "visibility" "DuaRequestVisibility" NOT NULL DEFAULT 'MEMBERS',
  "body" VARCHAR(1000) NOT NULL,
  "is_anonymous" BOOLEAN NOT NULL DEFAULT false,
  "status" "DuaRequestStatus" NOT NULL DEFAULT 'OPEN',
  "answered_at" TIMESTAMPTZ(6),
  "closed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "dua_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_dua_request_body" CHECK (length(btrim("body")) BETWEEN 5 AND 1000),
  CONSTRAINT "chk_private_dua_not_anonymous" CHECK (
    "visibility" = 'MEMBERS' OR "is_anonymous" = false
  )
);

CREATE UNIQUE INDEX "dua_requests_public_id_key" ON "dua_requests"("public_id");
CREATE INDEX "idx_dua_requests_feed"
  ON "dua_requests"("visibility", "status", "created_at");
CREATE INDEX "idx_dua_requests_author"
  ON "dua_requests"("author_id", "status", "created_at");

CREATE TABLE "dua_prayers" (
  "request_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "dua_prayers_pkey" PRIMARY KEY ("request_id", "user_id")
);

CREATE INDEX "idx_dua_prayers_user_created"
  ON "dua_prayers"("user_id", "created_at");

ALTER TABLE "dua_requests"
  ADD CONSTRAINT "dua_requests_author_id_fkey"
  FOREIGN KEY ("author_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dua_prayers"
  ADD CONSTRAINT "dua_prayers_request_id_fkey"
  FOREIGN KEY ("request_id") REFERENCES "dua_requests"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dua_prayers"
  ADD CONSTRAINT "dua_prayers_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "abuse_reports" ADD COLUMN "dua_request_id" UUID;
CREATE INDEX "idx_abuse_reports_target_dua"
  ON "abuse_reports"("dua_request_id", "status");
ALTER TABLE "abuse_reports"
  ADD CONSTRAINT "abuse_reports_dua_request_id_fkey"
  FOREIGN KEY ("dua_request_id") REFERENCES "dua_requests"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
