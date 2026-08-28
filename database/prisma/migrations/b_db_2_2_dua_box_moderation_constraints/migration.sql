-- Al-Saad DB-2.2 follow-up
-- Extend moderation target integrity constraints to first-class Dua Box requests.
-- Kept as a separate forward migration so already-applied DB-2.2 migrations remain immutable.

ALTER TABLE "abuse_reports"
  DROP CONSTRAINT "chk_abuse_report_exact_target",
  DROP CONSTRAINT "chk_abuse_report_target_type";

ALTER TABLE "abuse_reports"
  ADD CONSTRAINT "chk_abuse_report_exact_target" CHECK (
    (("reported_user_id" IS NOT NULL)::int +
     ("direct_message_id" IS NOT NULL)::int +
     ("member_group_id" IS NOT NULL)::int +
     ("dua_request_id" IS NOT NULL)::int) = 1
  ),
  ADD CONSTRAINT "chk_abuse_report_target_type" CHECK (
    ("target_type" = 'USER'
      AND "reported_user_id" IS NOT NULL
      AND "direct_message_id" IS NULL
      AND "member_group_id" IS NULL
      AND "dua_request_id" IS NULL) OR
    ("target_type" = 'DIRECT_MESSAGE'
      AND "reported_user_id" IS NULL
      AND "direct_message_id" IS NOT NULL
      AND "member_group_id" IS NULL
      AND "dua_request_id" IS NULL) OR
    ("target_type" = 'MEMBER_GROUP'
      AND "reported_user_id" IS NULL
      AND "direct_message_id" IS NULL
      AND "member_group_id" IS NOT NULL
      AND "dua_request_id" IS NULL) OR
    ("target_type" = 'DUA_REQUEST'
      AND "reported_user_id" IS NULL
      AND "direct_message_id" IS NULL
      AND "member_group_id" IS NULL
      AND "dua_request_id" IS NOT NULL)
  );

CREATE UNIQUE INDEX "uq_abuse_reports_active_dua"
  ON "abuse_reports"("reporter_id", "dua_request_id")
  WHERE "dua_request_id" IS NOT NULL AND "status" IN ('OPEN', 'IN_REVIEW');
