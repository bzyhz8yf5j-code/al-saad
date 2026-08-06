-- Al-Saad DB-1.1
-- Profile privacy and personalization integrity checks

DO $$
DECLARE
  required_column text;
  required_columns text[] := ARRAY[
    'profile_visibility',
    'show_full_name',
    'show_birth_date',
    'show_gender',
    'show_country',
    'show_city',
    'show_biography',
    'allow_direct_messages',
    'allow_group_invites',
    'personalization_enabled',
    'nearby_mosque_suggestions',
    'light_mode_enabled',
    'content_suggestions_enabled'
  ];
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type
    WHERE typname = 'ProfileVisibility'
  ) THEN
    RAISE EXCEPTION 'DB-1.1 ProfileVisibility enum is missing';
  END IF;

  FOREACH required_column IN ARRAY required_columns LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'users'
        AND column_name = required_column
        AND is_nullable = 'NO'
    ) THEN
      RAISE EXCEPTION 'Required DB-1.1 users column is missing or nullable: %', required_column;
    END IF;
  END LOOP;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'users'
      AND indexname = 'idx_users_profile_visibility'
  ) THEN
    RAISE EXCEPTION 'DB-1.1 profile visibility index is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'timezone'
      AND column_default LIKE '%Asia/Baghdad%'
  ) THEN
    RAISE EXCEPTION 'Expected Asia/Baghdad timezone default is missing';
  END IF;
END;
$$;
