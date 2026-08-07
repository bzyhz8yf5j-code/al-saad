-- Al-Saad DB-1.6 moderation assignment, appeals, and risk integrity checks.

DO $$
BEGIN
  IF to_regclass('public.moderation_appeals') IS NULL THEN
    RAISE EXCEPTION 'DB-1.6 table moderation_appeals is missing';
  END IF;

  IF to_regclass('public.user_moderation_profiles') IS NULL THEN
    RAISE EXCEPTION 'DB-1.6 table user_moderation_profiles is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'abuse_reports'
      AND column_name = 'subject_user_id'
      AND is_nullable = 'NO'
  ) THEN
    RAISE EXCEPTION 'DB-1.6 non-null abuse report subject is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_abuse_reports_subject_user'
      AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'DB-1.6 report subject derivation trigger is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'moderation_appeals_report_id_key'
  ) THEN
    RAISE EXCEPTION 'DB-1.6 one-appeal-per-report index is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_moderation_appeal_reason_not_blank'
  ) THEN
    RAISE EXCEPTION 'DB-1.6 appeal reason constraint is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_user_moderation_profile_nonnegative'
  ) THEN
    RAISE EXCEPTION 'DB-1.6 nonnegative risk score constraint is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'idx_abuse_reports_assignment_due'
  ) THEN
    RAISE EXCEPTION 'DB-1.6 assignment due index is missing';
  END IF;

  IF EXISTS (
    SELECT 1 FROM abuse_reports
    WHERE subject_user_id IS NULL
  ) THEN
    RAISE EXCEPTION 'DB-1.6 contains reports without a moderation subject';
  END IF;

  IF EXISTS (
    SELECT 1 FROM user_moderation_profiles
    WHERE strike_score < 0
       OR resolved_reports < 0
       OR warnings < 0
       OR content_removals < 0
       OR suspensions < 0
       OR group_archives < 0
       OR overturned_actions < 0
  ) THEN
    RAISE EXCEPTION 'DB-1.6 contains negative moderation counters';
  END IF;
END $$;
