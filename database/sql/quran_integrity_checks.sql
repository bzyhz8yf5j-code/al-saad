-- Al-Saad Quran reference integrity checks
-- Run after the approved Quran reference seed completes.

DO $$
DECLARE
  actual_count bigint;
  mismatch_count bigint;
BEGIN
  SELECT count(*) INTO actual_count FROM quran_surahs;
  IF actual_count <> 114 THEN
    RAISE EXCEPTION 'Expected 114 Quran surahs, found %', actual_count;
  END IF;

  SELECT count(*) INTO actual_count FROM quran_juz;
  IF actual_count <> 30 THEN
    RAISE EXCEPTION 'Expected 30 Quran juz records, found %', actual_count;
  END IF;

  SELECT count(*) INTO actual_count FROM quran_hizb;
  IF actual_count <> 60 THEN
    RAISE EXCEPTION 'Expected 60 Quran hizb records, found %', actual_count;
  END IF;

  SELECT count(*) INTO actual_count FROM quran_pages;
  IF actual_count <> 604 THEN
    RAISE EXCEPTION 'Expected 604 Mushaf pages, found %', actual_count;
  END IF;

  SELECT count(*) INTO actual_count FROM quran_ayahs;
  IF actual_count <> 6236 THEN
    RAISE EXCEPTION 'Expected 6236 numbered ayahs for the approved dataset, found %', actual_count;
  END IF;

  SELECT count(*) INTO mismatch_count
  FROM quran_surahs s
  LEFT JOIN (
    SELECT surah_number, count(*) AS ayah_count
    FROM quran_ayahs
    GROUP BY surah_number
  ) a USING (surah_number)
  WHERE COALESCE(a.ayah_count, 0) <> s.verses_count;

  IF mismatch_count <> 0 THEN
    RAISE EXCEPTION '% surah verse counts do not match quran_surahs.verses_count', mismatch_count;
  END IF;

  SELECT count(*) INTO mismatch_count
  FROM quran_ayahs
  WHERE text_hash !~ '^[0-9a-fA-F]{64}$';

  IF mismatch_count <> 0 THEN
    RAISE EXCEPTION '% Quran ayah hashes are missing or malformed', mismatch_count;
  END IF;

  SELECT count(*) INTO mismatch_count
  FROM (
    SELECT global_number
    FROM quran_ayahs
    GROUP BY global_number
    HAVING count(*) <> 1
  ) duplicates;

  IF mismatch_count <> 0 THEN
    RAISE EXCEPTION 'Duplicate Quran global numbers detected';
  END IF;

  SELECT count(*) INTO mismatch_count
  FROM quran_ayahs
  WHERE global_number < 1 OR global_number > 6236;

  IF mismatch_count <> 0 THEN
    RAISE EXCEPTION '% Quran global numbers are outside the approved range', mismatch_count;
  END IF;
END;
$$;
