-- Al-Saad DB-1.6
-- Moderation assignment, appeals, reversible decisions, and repeated-offender scoring.

CREATE TYPE "ModerationAppealStatus" AS ENUM (
  'OPEN',
  'IN_REVIEW',
  'UPHELD',
  'OVERTURNED',
  'WITHDRAWN'
);

CREATE TYPE "ModerationRiskLevel" AS ENUM (
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL'
);

ALTER TABLE "abuse_reports"
  ADD COLUMN "subject_user_id" UUID,
  ADD COLUMN "assigned_at" TIMESTAMPTZ(6),
  ADD COLUMN "review_started_at" TIMESTAMPTZ(6),
  ADD COLUMN "assignment_due_at" TIMESTAMPTZ(6),
  ADD COLUMN "resolution_snapshot" JSONB,
  ADD COLUMN "overturned_at" TIMESTAMPTZ(6),
  ADD COLUMN "overturned_by_id" UUID,
  ADD COLUMN "overturn_reason" TEXT;

CREATE OR REPLACE FUNCTION "set_abuse_report_subject_user"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW."subject_user_id" := CASE
    WHEN NEW."reported_user_id" IS NOT NULL THEN NEW."reported_user_id"
    WHEN NEW."direct_message_id" IS NOT NULL THEN (
      SELECT message."sender_id"
      FROM "direct_messages" AS message
      WHERE message."id" = NEW."direct_message_id"
    )
    WHEN NEW."member_group_id" IS NOT NULL THEN (
      SELECT member_group."owner_id"
      FROM "member_groups" AS member_group
      WHERE member_group."id" = NEW."member_group_id"
    )
    ELSE NULL
  END;

  IF NEW."subject_user_id" IS NULL THEN
    RAISE EXCEPTION 'Unable to derive moderation subject user';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "trg_abuse_reports_subject_user"
BEFORE INSERT OR UPDATE OF "reported_user_id", "direct_message_id", "member_group_id"
ON "abuse_reports"
FOR EACH ROW
EXECUTE FUNCTION "set_abuse_report_subject_user"();

UPDATE "abuse_reports" AS report
SET "subject_user_id" = CASE
  WHEN report."reported_user_id" IS NOT NULL THEN report."reported_user_id"
  WHEN report."direct_message_id" IS NOT NULL THEN (
    SELECT message."sender_id"
    FROM "direct_messages" AS message
    WHERE message."id" = report."direct_message_id"
  )
  WHEN report."member_group_id" IS NOT NULL THEN (
    SELECT member_group."owner_id"
    FROM "member_groups" AS member_group
    WHERE member_group."id" = report."member_group_id"
  )
  ELSE NULL
END;

ALTER TABLE "abuse_reports"
  ALTER COLUMN "subject_user_id" SET NOT NULL;

CREATE TABLE "moderation_appeals" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "report_id" UUID NOT NULL,
  "appellant_id" UUID NOT NULL,
  "status" "ModerationAppealStatus" NOT NULL DEFAULT 'OPEN',
  "reason" VARCHAR(2000) NOT NULL,
  "reviewer_id" UUID,
  "reviewer_note" TEXT,
  "submitted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "review_started_at" TIMESTAMPTZ(6),
  "resolved_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "moderation_appeals_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_moderation_appeal_reason_not_blank" CHECK (length(btrim("reason")) >= 10)
);

CREATE TABLE "user_moderation_profiles" (
  "user_id" UUID NOT NULL,
  "strike_score" INTEGER NOT NULL DEFAULT 0,
  "risk_level" "ModerationRiskLevel" NOT NULL DEFAULT 'LOW',
  "resolved_reports" INTEGER NOT NULL DEFAULT 0,
  "warnings" INTEGER NOT NULL DEFAULT 0,
  "content_removals" INTEGER NOT NULL DEFAULT 0,
  "suspensions" INTEGER NOT NULL DEFAULT 0,
  "group_archives" INTEGER NOT NULL DEFAULT 0,
  "overturned_actions" INTEGER NOT NULL DEFAULT 0,
  "last_incident_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "user_moderation_profiles_pkey" PRIMARY KEY ("user_id"),
  CONSTRAINT "chk_user_moderation_profile_nonnegative" CHECK (
    "strike_score" >= 0 AND
    "resolved_reports" >= 0 AND
    "warnings" >= 0 AND
    "content_removals" >= 0 AND
    "suspensions" >= 0 AND
    "group_archives" >= 0 AND
    "overturned_actions" >= 0
  )
);

CREATE UNIQUE INDEX "moderation_appeals_public_id_key"
  ON "moderation_appeals"("public_id");
CREATE UNIQUE INDEX "moderation_appeals_report_id_key"
  ON "moderation_appeals"("report_id");
CREATE INDEX "idx_moderation_appeals_queue"
  ON "moderation_appeals"("status", "submitted_at");
CREATE INDEX "idx_moderation_appeals_appellant"
  ON "moderation_appeals"("appellant_id", "submitted_at");
CREATE INDEX "idx_moderation_appeals_reviewer"
  ON "moderation_appeals"("reviewer_id", "status");

CREATE INDEX "idx_user_moderation_profiles_risk"
  ON "user_moderation_profiles"("risk_level", "strike_score");
CREATE INDEX "idx_user_moderation_profiles_last_incident"
  ON "user_moderation_profiles"("last_incident_at");

CREATE INDEX "idx_abuse_reports_subject_status"
  ON "abuse_reports"("subject_user_id", "status", "resolved_at");
CREATE INDEX "idx_abuse_reports_assignment_due"
  ON "abuse_reports"("assignment_due_at", "status");
DROP INDEX IF EXISTS "idx_abuse_reports_reviewer_status";
CREATE INDEX "idx_abuse_reports_reviewer_status"
  ON "abuse_reports"("reviewer_id", "status", "assignment_due_at");

ALTER TABLE "abuse_reports"
  ADD CONSTRAINT "abuse_reports_subject_user_id_fkey"
  FOREIGN KEY ("subject_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "abuse_reports"
  ADD CONSTRAINT "abuse_reports_overturned_by_id_fkey"
  FOREIGN KEY ("overturned_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "moderation_appeals"
  ADD CONSTRAINT "moderation_appeals_report_id_fkey"
  FOREIGN KEY ("report_id") REFERENCES "abuse_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "moderation_appeals"
  ADD CONSTRAINT "moderation_appeals_appellant_id_fkey"
  FOREIGN KEY ("appellant_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "moderation_appeals"
  ADD CONSTRAINT "moderation_appeals_reviewer_id_fkey"
  FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "user_moderation_profiles"
  ADD CONSTRAINT "user_moderation_profiles_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

WITH resolved_actions AS (
  SELECT
    "subject_user_id" AS user_id,
    count(*) FILTER (
      WHERE "status" = 'RESOLVED' AND "resolution_action" <> 'NONE'
    )::integer AS resolved_reports,
    count(*) FILTER (WHERE "resolution_action" = 'WARNING')::integer AS warnings,
    count(*) FILTER (WHERE "resolution_action" = 'CONTENT_REMOVED')::integer AS content_removals,
    count(*) FILTER (WHERE "resolution_action" = 'USER_SUSPENDED')::integer AS suspensions,
    count(*) FILTER (WHERE "resolution_action" = 'GROUP_ARCHIVED')::integer AS group_archives,
    coalesce(sum(CASE "resolution_action"
      WHEN 'WARNING' THEN 1
      WHEN 'CONTENT_REMOVED' THEN 2
      WHEN 'GROUP_ARCHIVED' THEN 3
      WHEN 'USER_SUSPENDED' THEN 5
      ELSE 0
    END), 0)::integer AS strike_score,
    max("resolved_at") AS last_incident_at
  FROM "abuse_reports"
  WHERE "status" = 'RESOLVED'
  GROUP BY "subject_user_id"
)
INSERT INTO "user_moderation_profiles" (
  "user_id",
  "strike_score",
  "risk_level",
  "resolved_reports",
  "warnings",
  "content_removals",
  "suspensions",
  "group_archives",
  "last_incident_at",
  "updated_at"
)
SELECT
  user_id,
  strike_score,
  CASE
    WHEN strike_score >= 10 THEN 'CRITICAL'::"ModerationRiskLevel"
    WHEN strike_score >= 6 THEN 'HIGH'::"ModerationRiskLevel"
    WHEN strike_score >= 3 THEN 'MEDIUM'::"ModerationRiskLevel"
    ELSE 'LOW'::"ModerationRiskLevel"
  END,
  resolved_reports,
  warnings,
  content_removals,
  suspensions,
  group_archives,
  last_incident_at,
  CURRENT_TIMESTAMP
FROM resolved_actions
WHERE strike_score > 0;
