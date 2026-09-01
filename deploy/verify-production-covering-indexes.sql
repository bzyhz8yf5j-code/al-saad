-- Read-only verification for the Production FK covering-index closeout.
-- Run after the migration has been deployed. The query must return six rows.

SELECT
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname IN (
    'idx_abuse_reports_overturned_by',
    'idx_family_invitations_inviter',
    'idx_family_wirds_creator',
    'idx_quran_daily_wird_khatmah',
    'idx_quran_translation_entries_ayah_fk',
    'idx_saad_seeds_reviewer'
  )
ORDER BY indexname;
