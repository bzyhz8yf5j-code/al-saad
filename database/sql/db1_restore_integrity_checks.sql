-- Al-Saad DB-1.0
-- Restore integrity checks
-- Run against a database restored from the DB-1.0 backup artifact.

DO $$
DECLARE
  required_table text;
  required_tables text[] := ARRAY[
    '_prisma_migrations',
    'users',
    'user_profiles',
    'user_devices',
    'user_sessions',
    'roles',
    'permissions',
    'role_permissions',
    'security_tokens',
    'two_factor_authentication',
    'login_attempts',
    'quran_surahs',
    'quran_ayahs',
    'quran_juz',
    'quran_hizb',
    'quran_pages',
    'quran_bookmarks',
    'quran_reading_progress'
  ];
BEGIN
  FOREACH required_table IN ARRAY required_tables LOOP
    IF to_regclass('public.' || required_table) IS NULL THEN
      RAISE EXCEPTION 'Required restored table is missing: %', required_table;
    END IF;
  END LOOP;

  IF to_regclass('public.quran_khatmah') IS NOT NULL
     OR to_regclass('public.quran_daily_wird') IS NOT NULL THEN
    RAISE EXCEPTION 'DB-2.0 Quran tables were restored into the DB-1.0 database';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'protect_quran_ayahs_from_update_delete'
      AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Restored Quran ayah immutability trigger is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'protect_quran_surahs_from_update_delete'
      AND NOT tgisinternal
  ) THEN
    RAISE EXCEPTION 'Restored Quran surah immutability trigger is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc
    WHERE proname = 'prevent_uncontrolled_quran_reference_mutation'
  ) THEN
    RAISE EXCEPTION 'Restored Quran mutation guard function is missing';
  END IF;
END;
$$;
