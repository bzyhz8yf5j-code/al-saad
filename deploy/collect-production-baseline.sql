-- Al-Saad production/recovery baseline. Read-only and deliberately aggregate-only.
-- Output is one JSON object and must never contain names, emails, phones, message bodies or tokens.

select json_build_object(
  'snapshot_utc', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
  'completed_prisma_migrations', (
    select count(*) from public._prisma_migrations
    where finished_at is not null and rolled_back_at is null
  ),
  'public_table_count', (
    select count(*) from information_schema.tables
    where table_schema = 'public' and table_type = 'BASE TABLE'
  ),
  'quran_surahs', (select count(*) from public.quran_surahs),
  'quran_ayahs', (select count(*) from public.quran_ayahs),
  'users_count', (select count(*) from public.users),
  'profiles_count', (select count(*) from public.user_profiles),
  'sessions_count', (select count(*) from public.user_sessions),
  'active_file_records', (select count(*) from public.stored_files where deleted_at is null)
)::text;
