-- Al-Saad DB-1.5 moderation integrity checks.

DO $$
BEGIN
  IF to_regclass('public.abuse_reports') IS NULL THEN
    RAISE EXCEPTION 'DB-1.5 table abuse_reports is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_abuse_report_exact_target'
  ) THEN
    RAISE EXCEPTION 'DB-1.5 exact-target constraint is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_abuse_report_target_type'
  ) THEN
    RAISE EXCEPTION 'DB-1.5 target-type constraint is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'uq_abuse_reports_active_user'
  ) THEN
    RAISE EXCEPTION 'DB-1.5 active user-report uniqueness index is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'uq_abuse_reports_active_message'
  ) THEN
    RAISE EXCEPTION 'DB-1.5 active message-report uniqueness index is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'uq_abuse_reports_active_group'
  ) THEN
    RAISE EXCEPTION 'DB-1.5 active group-report uniqueness index is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM permissions WHERE code = 'reports.read'
  ) THEN
    RAISE EXCEPTION 'Moderation permission reports.read is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM permissions WHERE code = 'reports.manage'
  ) THEN
    RAISE EXCEPTION 'Moderation permission reports.manage is missing';
  END IF;
END $$;
