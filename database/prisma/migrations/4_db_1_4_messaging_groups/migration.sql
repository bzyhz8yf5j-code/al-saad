-- Al-Saad DB-1.4
-- Persisted direct conversations, messages, member groups, memberships, and invitations.

CREATE TYPE "DirectConversationStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TYPE "MemberGroupStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TYPE "MemberGroupRole" AS ENUM ('OWNER', 'MODERATOR', 'MEMBER');
CREATE TYPE "MemberGroupInvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'EXPIRED');

CREATE TABLE "direct_conversations" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "participant_one_id" UUID NOT NULL,
  "participant_two_id" UUID NOT NULL,
  "status" "DirectConversationStatus" NOT NULL DEFAULT 'ACTIVE',
  "last_message_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "direct_conversations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_direct_conversation_distinct_participants" CHECK ("participant_one_id" <> "participant_two_id"),
  CONSTRAINT "chk_direct_conversation_canonical_pair" CHECK ("participant_one_id" < "participant_two_id")
);

CREATE TABLE "direct_messages" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "conversation_id" UUID NOT NULL,
  "sender_id" UUID NOT NULL,
  "body" TEXT NOT NULL,
  "read_at" TIMESTAMPTZ(6),
  "edited_at" TIMESTAMPTZ(6),
  "deleted_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "direct_messages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_direct_message_body_not_blank" CHECK (length(btrim("body")) > 0),
  CONSTRAINT "chk_direct_message_body_length" CHECK (char_length("body") <= 4000)
);

CREATE TABLE "member_groups" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "owner_id" UUID NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  "description" TEXT,
  "status" "MemberGroupStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "member_groups_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_member_group_name_not_blank" CHECK (length(btrim("name")) >= 2)
);

CREATE TABLE "member_group_memberships" (
  "group_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role" "MemberGroupRole" NOT NULL DEFAULT 'MEMBER',
  "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "member_group_memberships_pkey" PRIMARY KEY ("group_id", "user_id")
);

CREATE TABLE "member_group_invitations" (
  "id" UUID NOT NULL,
  "public_id" VARCHAR(20) NOT NULL,
  "group_id" UUID NOT NULL,
  "inviter_id" UUID NOT NULL,
  "invitee_id" UUID NOT NULL,
  "status" "MemberGroupInvitationStatus" NOT NULL DEFAULT 'PENDING',
  "message" VARCHAR(500),
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "responded_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "member_group_invitations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_group_invitation_distinct_users" CHECK ("inviter_id" <> "invitee_id")
);

CREATE UNIQUE INDEX "direct_conversations_public_id_key" ON "direct_conversations"("public_id");
CREATE UNIQUE INDEX "uq_direct_conversation_pair" ON "direct_conversations"("participant_one_id", "participant_two_id");
CREATE INDEX "idx_direct_conversations_first_last" ON "direct_conversations"("participant_one_id", "last_message_at");
CREATE INDEX "idx_direct_conversations_second_last" ON "direct_conversations"("participant_two_id", "last_message_at");
CREATE INDEX "idx_direct_conversations_status" ON "direct_conversations"("status");

CREATE UNIQUE INDEX "direct_messages_public_id_key" ON "direct_messages"("public_id");
CREATE INDEX "idx_direct_messages_conversation_created" ON "direct_messages"("conversation_id", "created_at");
CREATE INDEX "idx_direct_messages_sender_created" ON "direct_messages"("sender_id", "created_at");
CREATE INDEX "idx_direct_messages_unread" ON "direct_messages"("conversation_id", "read_at");

CREATE UNIQUE INDEX "member_groups_public_id_key" ON "member_groups"("public_id");
CREATE INDEX "idx_member_groups_owner_status" ON "member_groups"("owner_id", "status");
CREATE INDEX "idx_member_groups_status_created" ON "member_groups"("status", "created_at");

CREATE INDEX "idx_member_group_memberships_user_joined" ON "member_group_memberships"("user_id", "joined_at");
CREATE INDEX "idx_member_group_memberships_group_role" ON "member_group_memberships"("group_id", "role");

CREATE UNIQUE INDEX "member_group_invitations_public_id_key" ON "member_group_invitations"("public_id");
CREATE UNIQUE INDEX "uq_member_group_invitations_pending" ON "member_group_invitations"("group_id", "invitee_id") WHERE "status" = 'PENDING';
CREATE INDEX "idx_member_group_invitations_invitee_status" ON "member_group_invitations"("invitee_id", "status", "created_at");
CREATE INDEX "idx_member_group_invitations_group_status" ON "member_group_invitations"("group_id", "status", "created_at");
CREATE INDEX "idx_member_group_invitations_inviter_created" ON "member_group_invitations"("inviter_id", "created_at");

ALTER TABLE "direct_conversations"
  ADD CONSTRAINT "direct_conversations_participant_one_id_fkey"
  FOREIGN KEY ("participant_one_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "direct_conversations"
  ADD CONSTRAINT "direct_conversations_participant_two_id_fkey"
  FOREIGN KEY ("participant_two_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "direct_messages"
  ADD CONSTRAINT "direct_messages_conversation_id_fkey"
  FOREIGN KEY ("conversation_id") REFERENCES "direct_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "direct_messages"
  ADD CONSTRAINT "direct_messages_sender_id_fkey"
  FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "member_groups"
  ADD CONSTRAINT "member_groups_owner_id_fkey"
  FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "member_group_memberships"
  ADD CONSTRAINT "member_group_memberships_group_id_fkey"
  FOREIGN KEY ("group_id") REFERENCES "member_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "member_group_memberships"
  ADD CONSTRAINT "member_group_memberships_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "member_group_invitations"
  ADD CONSTRAINT "member_group_invitations_group_id_fkey"
  FOREIGN KEY ("group_id") REFERENCES "member_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "member_group_invitations"
  ADD CONSTRAINT "member_group_invitations_inviter_id_fkey"
  FOREIGN KEY ("inviter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "member_group_invitations"
  ADD CONSTRAINT "member_group_invitations_invitee_id_fkey"
  FOREIGN KEY ("invitee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
