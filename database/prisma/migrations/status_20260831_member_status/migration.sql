-- Al-Saad member status / stories (24-hour expiry)
CREATE TYPE "MemberStatusKind" AS ENUM ('POST', 'PRAYER');

CREATE TABLE "member_statuses" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "author_id" UUID NOT NULL,
    "kind" "MemberStatusKind" NOT NULL DEFAULT 'POST',
    "body" VARCHAR(600) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "member_statuses_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "member_statuses_public_id_key" ON "member_statuses"("public_id");
CREATE INDEX "idx_member_statuses_active" ON "member_statuses"("expires_at", "created_at");
CREATE INDEX "idx_member_statuses_author_active" ON "member_statuses"("author_id", "expires_at", "created_at");

ALTER TABLE "member_statuses"
ADD CONSTRAINT "member_statuses_author_id_fkey"
FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
