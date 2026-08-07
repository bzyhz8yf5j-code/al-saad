-- Al-Saad DB-1.3
-- Privacy-safe member discovery and user blocking

CREATE TABLE "user_blocks" (
    "id" UUID NOT NULL,
    "blocker_id" UUID NOT NULL,
    "blocked_id" UUID NOT NULL,
    "reason" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_blocks_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_user_blocks_not_self" CHECK ("blocker_id" <> "blocked_id")
);

CREATE UNIQUE INDEX "uq_user_blocks_pair"
ON "user_blocks"("blocker_id", "blocked_id");

CREATE INDEX "idx_user_blocks_blocker_created"
ON "user_blocks"("blocker_id", "created_at");

CREATE INDEX "idx_user_blocks_blocked"
ON "user_blocks"("blocked_id");

ALTER TABLE "user_blocks"
ADD CONSTRAINT "user_blocks_blocker_id_fkey"
FOREIGN KEY ("blocker_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "user_blocks"
ADD CONSTRAINT "user_blocks_blocked_id_fkey"
FOREIGN KEY ("blocked_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
