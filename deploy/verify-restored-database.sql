-- Al-Saad Production restore verification (read-only)
-- Run ONLY against a separate restored database, never use this as a backup mechanism.

select current_database() as database_name,
       current_user as database_user,
       now() at time zone 'utc' as checked_at_utc;

select count(*) as completed_prisma_migrations
from public._prisma_migrations
where finished_at is not null
  and rolled_back_at is null;

select count(*) as public_table_count
from information_schema.tables
where table_schema = 'public'
  and table_type = 'BASE TABLE';

select
  to_regclass('public.users') is not null as users_table,
  to_regclass('public.user_profiles') is not null as user_profiles_table,
  to_regclass('public.user_sessions') is not null as user_sessions_table,
  to_regclass('public.quran_surahs') is not null as quran_surahs_table,
  to_regclass('public.quran_ayahs') is not null as quran_ayahs_table,
  to_regclass('public.prayer_settings') is not null as prayer_settings_table,
  to_regclass('public.member_groups') is not null as member_groups_table,
  to_regclass('public.stored_files') is not null as stored_files_table;

-- Reference Quran integrity. These counts are fixed for the verified release dataset.
select
  (select count(*) from public.quran_surahs) as quran_surahs,
  (select count(*) from public.quran_ayahs) as quran_ayahs;

-- Recovery sanity counts. Values may be zero on a newly opened service, but the queries
-- must execute successfully and should be compared with the production snapshot taken
-- immediately before the restore drill.
select
  (select count(*) from public.users) as users_count,
  (select count(*) from public.user_profiles) as profiles_count,
  (select count(*) from public.user_sessions) as sessions_count,
  (select count(*) from public.stored_files where deleted_at is null) as active_file_records;
