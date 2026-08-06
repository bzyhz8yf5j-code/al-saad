-- ============================================================
-- Al-Saad Platform
-- DB-1.1 — Profile privacy and personalization preferences
-- ============================================================

CREATE TYPE "ProfileVisibility" AS ENUM ('PRIVATE', 'MEMBERS', 'PUBLIC');

ALTER TABLE "users"
  ADD COLUMN "profile_visibility" "ProfileVisibility" NOT NULL DEFAULT 'MEMBERS',
  ADD COLUMN "show_full_name" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "show_birth_date" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "show_gender" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "show_country" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "show_city" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "show_biography" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "allow_direct_messages" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "allow_group_invites" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "personalization_enabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "nearby_mosque_suggestions" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "light_mode_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "content_suggestions_enabled" BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX "idx_users_profile_visibility"
  ON "users"("profile_visibility");
