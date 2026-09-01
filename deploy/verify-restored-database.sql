-- Al-Saad Production restore verification (read-only assertions after restore).
-- Run ONLY against a separate restored database. The restore operation itself is handled elsewhere.

select current_database() as database_name,
       current_user as database_user,
       now() at time zone 'utc' as checked_at_utc;

DO $$
DECLARE
  missing_tables text[] := ARRAY[]::text[];
  table_name text;
  surah_count bigint;
  ayah_count bigint;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'users',
    'user_profiles',
    'user_sessions',
    'quran_surahs',
    'quran_ayahs',
    'prayer_settings',
    'member_groups',
    'stored_files',
    '_prisma_migrations'
  ]
  LOOP
    IF to_regclass('public.' || table_name) IS NULL THEN
      missing_tables := array_append(missing_tables, table_name);
    END IF;
  END LOOP;

  IF cardinality(missing_tables) > 0 THEN
    RAISE EXCEPTION 'Restore verification missing required tables: %', array_to_string(missing_tables, ', ');
  END IF;

  SELECT count(*) INTO surah_count FROM public.quran_surahs;
  SELECT count(*) INTO ayah_count FROM public.quran_ayahs;
  IF surah_count <> 114 OR ayah_count <> 6236 THEN
    RAISE EXCEPTION 'Verified Quran reference mismatch after restore: surahs=%, ayahs=%', surah_count, ayah_count;
  END IF;
END $$;

select count(*) as completed_prisma_migrations
from public._prisma_migrations
where finished_at is not null
  and rolled_back_at is null;

select count(*) as public_table_count
from information_schema.tables
where table_schema = 'public'
  and table_type = 'BASE TABLE';

select
  (select count(*) from public.quran_surahs) as quran_surahs,
  (select count(*) from public.quran_ayahs) as quran_ayahs;

-- Aggregate sanity counts only. Compare with the snapshot taken immediately before pg_dump.
select
  (select count(*) from public.users) as users_count,
  (select count(*) from public.user_profiles) as profiles_count,
  (select count(*) from public.user_sessions) as sessions_count,
  (select count(*) from public.stored_files where deleted_at is null) as active_file_records;
