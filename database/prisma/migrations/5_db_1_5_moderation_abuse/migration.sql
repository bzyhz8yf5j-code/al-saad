-- Al-Saad DB-1.5
-- Abuse reports, moderation queues, evidence snapshots, and resolution actions.

CREATE TYPE "AbuseReportTargetType" AS ENUM ('USER', 'DIRECT_MESSAGE', 'MEMBER_GROUP');
CREATE TYPE "AbuseReportReason" AS ENUM (
  'SPAM',
  'HARASSMENT',
  'HATE_OR_ABUSE',
  'IMPERSONATION',
  'INAPPROPRIATE_CONTENT',
  'SCAM_OR_FRAUD',
  'PRIVACY_VIOLATION',
  'OTHER'
);
CREATE TYPE "AbuseReportStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED');
CREATE TYPE "ModerationResolutionAction" AS ENUM (
  'NONE',
  'WARNING',
  'CONTENT_REMOVED',
  'USER_SUSPENDED',
  'GROUP_ARCHIVED'
);

CREATE TABLE "abuse_reports" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "reporter_id" UUID NOT NULL,
  "target_type" "AbuseReportTargetType" NOT NULL,
  "reason" "AbuseReportReason" NOT NULL,
  "details" VARCHAR(2000),
  "status" "AbuseReportStatus" NOT NULL DEFAULT 'OPEN',
  "priority" "ReviewPriority" NOT NULL DEFAULT 'NORMAL',
  "reported_user_id" UUID,
  "direct_message_id" UUID,
  "member_group_id" UUID,
  "evidence" JSONB,
  "reviewer_id" UUID,
  "moderator_note" TEXT,
  "resolution_action" "ModerationResolutionAction",
  "resolved_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "abuse_reports_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_abuse_report_details_not_blank" CHECK ("details" IS NULL OR length(btrim("details")) > 0),
  CONSTRAINT "chk_abuse_report_exact_target" CHECK (
    (("reported_user_id" IS NOT NULL)::int +
     ("direct_message_id" IS NOT NULL)::int +
     ("member_group_id" IS NOT NULL)::int) = 1
  ),
  CONSTRAINT "chk_abuse_report_target_type" CHECK (
    ("target_type" = 'USER' AND "reported_user_id" IS NOT NULL AND "direct_message_id" IS NULL AND "member_group_id" IS NULL) OR
    ("target_type" = 'DIRECT_MESSAGE' AND "reported_user_id" IS NULL AND "direct_message_id" IS NOT NULL AND "member_group_id" IS NULL) OR
    ("target_type" = 'MEMBER_GROUP' AND "reported_user_id" IS NULL AND "direct_message_id" IS NULL AND "member_group_id" IS NOT NULL)
  ),
  CONSTRAINT "chk_abuse_report_resolution" CHECK (
    ("status" IN ('OPEN', 'IN_REVIEW') AND "resolved_at" IS NULL) OR
    ("status" IN ('RESOLVED', 'DISMISSED') AND "resolved_at" IS NOT NULL)
  )
);

CREATE UNIQUE INDEX "abuse_reports_public_id_key" ON "abuse_reports"("public_id");
CREATE UNIQUE INDEX "uq_abuse_reports_active_user" ON "abuse_reports"("reporter_id", "reported_user_id")
  WHERE "reported_user_id" IS NOT NULL AND "status" IN ('OPEN', 'IN_REVIEW');
CREATE UNIQUE INDEX "uq_abuse_reports_active_message" ON "abuse_reports"("reporter_id", "direct_message_id")
  WHERE "direct_message_id" IS NOT NULL AND "status" IN ('OPEN', 'IN_REVIEW');
CREATE UNIQUE INDEX "uq_abuse_reports_active_group" ON "abuse_reports"("reporter_id", "member_group_id")
  WHERE "member_group_id" IS NOT NULL AND "status" IN ('OPEN', 'IN_REVIEW');
CREATE INDEX "idx_abuse_reports_queue" ON "abuse_reports"("status", "priority", "created_at");
CREATE INDEX "idx_abuse_reports_reporter_created" ON "abuse_reports"("reporter_id", "created_at");
CREATE INDEX "idx_abuse_reports_target_user" ON "abuse_reports"("reported_user_id", "status");
CREATE INDEX "idx_abuse_reports_target_message" ON "abuse_reports"("direct_message_id", "status");
CREATE INDEX "idx_abuse_reports_target_group" ON "abuse_reports"("member_group_id", "status");
CREATE INDEX "idx_abuse_reports_reviewer_status" ON "abuse_reports"("reviewer_id", "status");

ALTER TABLE "abuse_reports"
  ADD CONSTRAINT "abuse_reports_reporter_id_fkey"
  FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "abuse_reports"
  ADD CONSTRAINT "abuse_reports_reported_user_id_fkey"
  FOREIGN KEY ("reported_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "abuse_reports"
  ADD CONSTRAINT "abuse_reports_direct_message_id_fkey"
  FOREIGN KEY ("direct_message_id") REFERENCES "direct_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "abuse_reports"
  ADD CONSTRAINT "abuse_reports_member_group_id_fkey"
  FOREIGN KEY ("member_group_id") REFERENCES "member_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "abuse_reports"
  ADD CONSTRAINT "abuse_reports_reviewer_id_fkey"
  FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
