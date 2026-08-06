-- Al-Saad DB-1.0
-- Quran reference immutability controls
-- Include this script in the reviewed baseline migration after the canonical tables exist.

CREATE OR REPLACE FUNCTION prevent_uncontrolled_quran_reference_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('app.allow_quran_reference_write', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION
      'Quran reference data is immutable outside the controlled import process';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_quran_ayahs_from_update_delete ON quran_ayahs;
CREATE TRIGGER protect_quran_ayahs_from_update_delete
BEFORE UPDATE OR DELETE ON quran_ayahs
FOR EACH ROW
EXECUTE FUNCTION prevent_uncontrolled_quran_reference_mutation();

DROP TRIGGER IF EXISTS protect_quran_surahs_from_update_delete ON quran_surahs;
CREATE TRIGGER protect_quran_surahs_from_update_delete
BEFORE UPDATE OR DELETE ON quran_surahs
FOR EACH ROW
EXECUTE FUNCTION prevent_uncontrolled_quran_reference_mutation();

-- Controlled importer transaction example:
-- BEGIN;
-- SELECT set_config('app.allow_quran_reference_write', 'on', true);
-- Perform verified reference import or correction here.
-- COMMIT;

-- The application and ordinary administration connections must never set this flag.
