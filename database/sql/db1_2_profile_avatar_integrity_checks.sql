-- Al-Saad DB-1.2 profile avatar integrity checks

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'user_profiles'
      AND column_name = 'avatar_file_id'
      AND data_type = 'uuid'
  ) THEN
    RAISE EXCEPTION 'DB-1.2 avatar_file_id column is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'user_profiles_avatar_file_id_fkey'
  ) THEN
    RAISE EXCEPTION 'DB-1.2 avatar ownership foreign key is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'user_profiles_avatar_file_id_key'
  ) THEN
    RAISE EXCEPTION 'DB-1.2 avatar uniqueness index is missing';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM user_profiles p
    JOIN stored_files f ON f.id = p.avatar_file_id
    WHERE f.owner_id IS DISTINCT FROM p.user_id
       OR f.status <> 'READY'
       OR f.deleted_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'A profile references an invalid or foreign-owned avatar file';
  END IF;
END;
$$;
