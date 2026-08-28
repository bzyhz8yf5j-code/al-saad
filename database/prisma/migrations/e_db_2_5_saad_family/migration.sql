-- Al-Saad DB-2.5
-- Private family circles, invitations, shared daily wird, and reminder settings.

CREATE TYPE "FamilySpaceStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TYPE "FamilyMemberRole" AS ENUM ('OWNER', 'MEMBER');
CREATE TYPE "FamilyInvitationStatus" AS ENUM (
  'PENDING',
  'ACCEPTED',
  'DECLINED',
  'CANCELLED',
  'EXPIRED'
);

CREATE TABLE "family_spaces" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "owner_id" UUID NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "description" VARCHAR(1000),
  "status" "FamilySpaceStatus" NOT NULL DEFAULT 'ACTIVE',
  "reminder_enabled" BOOLEAN NOT NULL DEFAULT false,
  "reminder_time" VARCHAR(5),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "family_spaces_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_family_space_name" CHECK (length(btrim("name")) BETWEEN 2 AND 120),
  CONSTRAINT "chk_family_space_description" CHECK ("description" IS NULL OR length(btrim("description")) > 0),
  CONSTRAINT "chk_family_reminder_time" CHECK (
    ("reminder_enabled" = false AND "reminder_time" IS NULL) OR
    ("reminder_enabled" = true AND "reminder_time" ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$')
  )
);

CREATE TABLE "family_memberships" (
  "family_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role" "FamilyMemberRole" NOT NULL DEFAULT 'MEMBER',
  "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "family_memberships_pkey" PRIMARY KEY ("family_id", "user_id")
);

CREATE TABLE "family_invitations" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "family_id" UUID NOT NULL,
  "inviter_id" UUID NOT NULL,
  "invitee_id" UUID NOT NULL,
  "status" "FamilyInvitationStatus" NOT NULL DEFAULT 'PENDING',
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "responded_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "family_invitations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_family_invitation_people" CHECK ("inviter_id" <> "invitee_id"),
  CONSTRAINT "chk_family_invitation_response" CHECK (
    ("status" = 'PENDING' AND "responded_at" IS NULL) OR
    ("status" <> 'PENDING' AND "responded_at" IS NOT NULL)
  )
);

CREATE TABLE "family_wirds" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "family_id" UUID NOT NULL,
  "creator_id" UUID NOT NULL,
  "date_key" DATE NOT NULL,
  "title" VARCHAR(150) NOT NULL,
  "body" VARCHAR(1000) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "family_wirds_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_family_wird_title" CHECK (length(btrim("title")) BETWEEN 2 AND 150),
  CONSTRAINT "chk_family_wird_body" CHECK (length(btrim("body")) BETWEEN 2 AND 1000)
);

CREATE TABLE "family_wird_completions" (
  "wird_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "completed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "family_wird_completions_pkey" PRIMARY KEY ("wird_id", "user_id")
);

CREATE UNIQUE INDEX "family_spaces_public_id_key" ON "family_spaces"("public_id");
CREATE INDEX "idx_family_spaces_owner_status" ON "family_spaces"("owner_id", "status");
CREATE INDEX "idx_family_spaces_status_created" ON "family_spaces"("status", "created_at");

CREATE INDEX "idx_family_memberships_user_joined" ON "family_memberships"("user_id", "joined_at");
CREATE INDEX "idx_family_memberships_family_role" ON "family_memberships"("family_id", "role");

CREATE UNIQUE INDEX "family_invitations_public_id_key" ON "family_invitations"("public_id");
CREATE INDEX "idx_family_invitations_invitee_status" ON "family_invitations"("invitee_id", "status", "created_at");
CREATE INDEX "idx_family_invitations_family_status" ON "family_invitations"("family_id", "status", "created_at");
CREATE UNIQUE INDEX "uq_family_pending_invitation" ON "family_invitations"("family_id", "invitee_id")
  WHERE "status" = 'PENDING';

CREATE UNIQUE INDEX "family_wirds_public_id_key" ON "family_wirds"("public_id");
CREATE UNIQUE INDEX "uq_family_wirds_family_date" ON "family_wirds"("family_id", "date_key");
CREATE INDEX "idx_family_wirds_family_date" ON "family_wirds"("family_id", "date_key");
CREATE INDEX "idx_family_wird_completions_user" ON "family_wird_completions"("user_id", "completed_at");

ALTER TABLE "family_spaces"
  ADD CONSTRAINT "family_spaces_owner_id_fkey"
  FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "family_memberships"
  ADD CONSTRAINT "family_memberships_family_id_fkey"
  FOREIGN KEY ("family_id") REFERENCES "family_spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "family_memberships"
  ADD CONSTRAINT "family_memberships_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "family_invitations"
  ADD CONSTRAINT "family_invitations_family_id_fkey"
  FOREIGN KEY ("family_id") REFERENCES "family_spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "family_invitations"
  ADD CONSTRAINT "family_invitations_inviter_id_fkey"
  FOREIGN KEY ("inviter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "family_invitations"
  ADD CONSTRAINT "family_invitations_invitee_id_fkey"
  FOREIGN KEY ("invitee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "family_wirds"
  ADD CONSTRAINT "family_wirds_family_id_fkey"
  FOREIGN KEY ("family_id") REFERENCES "family_spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "family_wirds"
  ADD CONSTRAINT "family_wirds_creator_id_fkey"
  FOREIGN KEY ("creator_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "family_wird_completions"
  ADD CONSTRAINT "family_wird_completions_wird_id_fkey"
  FOREIGN KEY ("wird_id") REFERENCES "family_wirds"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "family_wird_completions"
  ADD CONSTRAINT "family_wird_completions_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
