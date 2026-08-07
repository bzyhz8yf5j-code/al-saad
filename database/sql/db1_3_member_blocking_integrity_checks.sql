-- Al-Saad DB-1.3
-- User blocking integrity checks

DO $$
BEGIN
  IF to_regclass('public.user_blocks') IS NULL THEN
    RAISE EXCEPTION 'DB-1.3 user_blocks table is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'user_blocks'
      AND indexname = 'uq_user_blocks_pair'
  ) THEN
    RAISE EXCEPTION 'DB-1.3 unique block-pair index is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_user_blocks_not_self'
      AND conrelid = 'public.user_blocks'::regclass
  ) THEN
    RAISE EXCEPTION 'DB-1.3 self-block prevention constraint is missing';
  END IF;

  IF (
    SELECT count(*)
    FROM pg_constraint
    WHERE conrelid = 'public.user_blocks'::regclass
      AND contype = 'f'
  ) <> 2 THEN
    RAISE EXCEPTION 'DB-1.3 expected two user_blocks foreign keys';
  END IF;
END;
$$;
