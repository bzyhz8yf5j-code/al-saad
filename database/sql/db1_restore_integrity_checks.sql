-- Al-Saad committed migration chain
-- Restore integrity checks
-- Run against a database restored from the current backup artifact.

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
    'quran_reading_progress',
    'quran_khatmah',
    'quran_khatmah_progress',
    'quran_daily_wird'
  ];
BEGIN
  FOREACH required_table IN ARRAY required_tables LOOP
    IF to_regclass('public.' || required_table) IS NULL THEN
      RAISE EXCEPTION 'Required restored table is missing: %', required_table;
    END IF;
  END LOOP;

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
