-- DB-2.9 — transitional username sign-in support.
-- Existing accounts remain valid with email-only credentials; username is nullable
-- until the rollout/backfill is completed.

ALTER TABLE "users"
  ADD COLUMN "username" VARCHAR(30),
  ADD COLUMN "normalized_username" VARCHAR(30);

CREATE UNIQUE INDEX "users_normalized_username_key"
  ON "users"("normalized_username");
