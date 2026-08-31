-- Al-Saad member status media and unique view receipts
CREATE TYPE "MemberStatusMediaKind" AS ENUM ('IMAGE', 'VIDEO');

ALTER TABLE "member_statuses"
ADD COLUMN "media_file_id" UUID,
ADD COLUMN "media_kind" "MemberStatusMediaKind";

CREATE INDEX "idx_member_statuses_media_file"
ON "member_statuses"("media_file_id");

ALTER TABLE "member_statuses"
ADD CONSTRAINT "member_statuses_media_file_id_fkey"
FOREIGN KEY ("media_file_id") REFERENCES "stored_files"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "member_status_views" (
    "id" UUID NOT NULL,
    "status_id" UUID NOT NULL,
    "viewer_id" UUID NOT NULL,
    "viewed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "member_status_views_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_member_status_views_status_viewer"
ON "member_status_views"("status_id", "viewer_id");
CREATE INDEX "idx_member_status_views_status_time"
ON "member_status_views"("status_id", "viewed_at");
CREATE INDEX "idx_member_status_views_viewer_time"
ON "member_status_views"("viewer_id", "viewed_at");

ALTER TABLE "member_status_views"
ADD CONSTRAINT "member_status_views_status_id_fkey"
FOREIGN KEY ("status_id") REFERENCES "member_statuses"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "member_status_views"
ADD CONSTRAINT "member_status_views_viewer_id_fkey"
FOREIGN KEY ("viewer_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
