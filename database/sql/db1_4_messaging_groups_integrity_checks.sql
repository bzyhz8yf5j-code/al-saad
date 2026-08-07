-- Al-Saad DB-1.4
-- Messaging and group invitation integrity checks

DO $$
DECLARE
  required_table text;
  required_tables text[] := ARRAY[
    'direct_conversations',
    'direct_messages',
    'member_groups',
    'member_group_memberships',
    'member_group_invitations'
  ];
BEGIN
  FOREACH required_table IN ARRAY required_tables LOOP
    IF to_regclass('public.' || required_table) IS NULL THEN
      RAISE EXCEPTION 'Required DB-1.4 table is missing: %', required_table;
    END IF;
  END LOOP;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DirectConversationStatus') THEN
    RAISE EXCEPTION 'DirectConversationStatus enum is missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MemberGroupStatus') THEN
    RAISE EXCEPTION 'MemberGroupStatus enum is missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MemberGroupRole') THEN
    RAISE EXCEPTION 'MemberGroupRole enum is missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MemberGroupInvitationStatus') THEN
    RAISE EXCEPTION 'MemberGroupInvitationStatus enum is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'direct_conversations'
      AND indexname = 'uq_direct_conversation_pair'
  ) THEN
    RAISE EXCEPTION 'Direct-conversation pair uniqueness index is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'member_group_invitations'
      AND indexname = 'uq_member_group_invitations_pending'
      AND indexdef ILIKE '%WHERE%status%PENDING%'
  ) THEN
    RAISE EXCEPTION 'Pending group-invitation partial unique index is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_direct_conversation_distinct_participants'
      AND contype = 'c'
  ) THEN
    RAISE EXCEPTION 'Direct-conversation distinct-participant constraint is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_direct_conversation_canonical_pair'
      AND contype = 'c'
  ) THEN
    RAISE EXCEPTION 'Direct-conversation canonical-pair constraint is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_direct_message_body_length'
      AND contype = 'c'
  ) THEN
    RAISE EXCEPTION 'Direct-message length constraint is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_group_invitation_distinct_users'
      AND contype = 'c'
  ) THEN
    RAISE EXCEPTION 'Group-invitation distinct-user constraint is missing';
  END IF;
END;
$$;
