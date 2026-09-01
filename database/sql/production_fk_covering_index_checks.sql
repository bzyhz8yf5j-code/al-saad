DO $$
DECLARE
  index_count integer;
BEGIN
  SELECT count(*)
  INTO index_count
  FROM pg_indexes
  WHERE schemaname = 'public'
    AND indexname IN (
      'idx_abuse_reports_overturned_by',
      'idx_family_invitations_inviter',
      'idx_family_wirds_creator',
      'idx_quran_daily_wird_khatmah',
      'idx_quran_translation_entries_ayah_fk',
      'idx_saad_seeds_reviewer'
    );

  IF index_count <> 6 THEN
    RAISE EXCEPTION 'Expected 6 Production FK covering indexes, found %', index_count;
  END IF;
END
$$;
