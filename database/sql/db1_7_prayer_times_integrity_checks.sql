\set ON_ERROR_STOP on

DO $$
BEGIN
  IF to_regclass('public.prayer_settings') IS NULL THEN
    RAISE EXCEPTION 'DB-1.7 missing prayer_settings';
  END IF;
  IF to_regclass('public.prayer_schedule_cache') IS NULL THEN
    RAISE EXCEPTION 'DB-1.7 missing prayer_schedule_cache';
  END IF;
  IF to_regclass('public.prayer_alert_deliveries') IS NULL THEN
    RAISE EXCEPTION 'DB-1.7 missing prayer_alert_deliveries';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'prayer_settings_user_id_key'
      AND conrelid = 'public.prayer_settings'::regclass
  ) THEN
    RAISE EXCEPTION 'DB-1.7 missing one-setting-per-user constraint';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'uq_prayer_schedule_user_date'
      AND conrelid = 'public.prayer_schedule_cache'::regclass
  ) THEN
    RAISE EXCEPTION 'DB-1.7 missing one-schedule-per-user-date constraint';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'uq_prayer_alert_delivery'
      AND conrelid = 'public.prayer_alert_deliveries'::regclass
  ) THEN
    RAISE EXCEPTION 'DB-1.7 missing duplicate-alert prevention constraint';
  END IF;
END $$;

DO $$
DECLARE
  test_user UUID := gen_random_uuid();
BEGIN
  INSERT INTO users (id, public_id, status, preferred_language, timezone, created_at, updated_at)
  VALUES (test_user, 'usr_prayercheck00001', 'ACTIVE', 'ar', 'Asia/Baghdad', now(), now());

  INSERT INTO prayer_settings (
    user_id, location_mode, city, country_code, timezone,
    calculation_method, madhab, alert_mode, minutes_before, sound_mode
  ) VALUES (
    test_user, 'CITY', 'Baghdad', 'IQ', 'Asia/Baghdad',
    'IRAQ_DEFAULT', 'STANDARD', 'BOTH', 10, 'GENTLE'
  );

  BEGIN
    INSERT INTO prayer_settings (user_id) VALUES (test_user);
    RAISE EXCEPTION 'DB-1.7 allowed duplicate prayer settings';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;

  INSERT INTO prayer_schedule_cache (
    user_id, prayer_date, timezone, latitude, longitude,
    calculation_method, madhab, calculation_version, schedule,
    fingerprint, expires_at
  ) VALUES (
    test_user, CURRENT_DATE, 'Asia/Baghdad', 33.315241, 44.366067,
    'IRAQ_DEFAULT', 'STANDARD', 'adhan-js@4.4.4',
    '{"fajr":"2026-08-07T01:00:00.000Z"}'::jsonb,
    repeat('a', 64), now() + interval '2 days'
  );

  INSERT INTO prayer_alert_deliveries (
    user_id, prayer_date, prayer, alert_kind, status, scheduled_for
  ) VALUES (
    test_user, CURRENT_DATE, 'FAJR', 'AT_TIME', 'SCHEDULED', now() + interval '1 hour'
  );

  BEGIN
    INSERT INTO prayer_alert_deliveries (
      user_id, prayer_date, prayer, alert_kind, status, scheduled_for
    ) VALUES (
      test_user, CURRENT_DATE, 'FAJR', 'AT_TIME', 'SCHEDULED', now() + interval '1 hour'
    );
    RAISE EXCEPTION 'DB-1.7 allowed duplicate prayer alert';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;

  DELETE FROM users WHERE id = test_user;

  IF EXISTS (SELECT 1 FROM prayer_settings WHERE user_id = test_user)
     OR EXISTS (SELECT 1 FROM prayer_schedule_cache WHERE user_id = test_user)
     OR EXISTS (SELECT 1 FROM prayer_alert_deliveries WHERE user_id = test_user) THEN
    RAISE EXCEPTION 'DB-1.7 cascade cleanup failed';
  END IF;
END $$;

SELECT 'DB-1.7 prayer settings, schedules, and alert idempotency checks passed.' AS result;
