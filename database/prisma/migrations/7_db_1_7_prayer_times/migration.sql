-- Al-Saad DB-1.7: persisted prayer settings, cached schedules, and idempotent alerts

CREATE TYPE "PrayerLocationMode" AS ENUM ('CITY', 'DEVICE');
CREATE TYPE "PrayerCalculationMethod" AS ENUM (
  'IRAQ_DEFAULT',
  'MUSLIM_WORLD_LEAGUE',
  'UMM_AL_QURA',
  'EGYPTIAN',
  'KARACHI',
  'DUBAI',
  'QATAR',
  'KUWAIT',
  'SINGAPORE',
  'TURKEY',
  'MOONSIGHTING_COMMITTEE'
);
CREATE TYPE "PrayerMadhab" AS ENUM ('STANDARD', 'HANAFI');
CREATE TYPE "PrayerAlertMode" AS ENUM ('AT_TIME', 'BEFORE', 'BOTH');
CREATE TYPE "PrayerSoundMode" AS ENUM ('GENTLE', 'ADHAN');
CREATE TYPE "PrayerName" AS ENUM ('FAJR', 'SUNRISE', 'DHUHR', 'ASR', 'MAGHRIB', 'ISHA', 'NIGHT_PRAYER');
CREATE TYPE "PrayerAlertKind" AS ENUM ('BEFORE', 'AT_TIME');
CREATE TYPE "PrayerAlertStatus" AS ENUM ('SCHEDULED', 'SENT', 'SKIPPED', 'FAILED', 'CANCELLED');

CREATE TABLE "prayer_settings" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "location_mode" "PrayerLocationMode" NOT NULL DEFAULT 'CITY',
  "city" VARCHAR(100),
  "country_code" CHAR(2) NOT NULL DEFAULT 'IQ',
  "latitude" DECIMAL(9,6),
  "longitude" DECIMAL(9,6),
  "timezone" VARCHAR(100) NOT NULL DEFAULT 'Asia/Baghdad',
  "location_consent_at" TIMESTAMPTZ(6),
  "calculation_method" "PrayerCalculationMethod" NOT NULL DEFAULT 'IRAQ_DEFAULT',
  "madhab" "PrayerMadhab" NOT NULL DEFAULT 'STANDARD',
  "alert_mode" "PrayerAlertMode" NOT NULL DEFAULT 'AT_TIME',
  "minutes_before" SMALLINT NOT NULL DEFAULT 10,
  "sound_mode" "PrayerSoundMode" NOT NULL DEFAULT 'GENTLE',
  "respect_quiet_hours" BOOLEAN NOT NULL DEFAULT false,
  "fajr_enabled" BOOLEAN NOT NULL DEFAULT true,
  "dhuhr_enabled" BOOLEAN NOT NULL DEFAULT true,
  "asr_enabled" BOOLEAN NOT NULL DEFAULT true,
  "maghrib_enabled" BOOLEAN NOT NULL DEFAULT true,
  "isha_enabled" BOOLEAN NOT NULL DEFAULT true,
  "sunrise_enabled" BOOLEAN NOT NULL DEFAULT false,
  "night_prayer_enabled" BOOLEAN NOT NULL DEFAULT false,
  "calculation_version" VARCHAR(80) NOT NULL DEFAULT 'adhan-js@4.4.4',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "prayer_settings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "prayer_settings_user_id_key" UNIQUE ("user_id"),
  CONSTRAINT "prayer_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "prayer_settings_coordinates_pair" CHECK (("latitude" IS NULL) = ("longitude" IS NULL)),
  CONSTRAINT "prayer_settings_latitude_range" CHECK ("latitude" IS NULL OR "latitude" BETWEEN -90 AND 90),
  CONSTRAINT "prayer_settings_longitude_range" CHECK ("longitude" IS NULL OR "longitude" BETWEEN -180 AND 180),
  CONSTRAINT "prayer_settings_minutes_before_range" CHECK ("minutes_before" BETWEEN 1 AND 60),
  CONSTRAINT "prayer_settings_device_requires_consent" CHECK ("location_mode" <> 'DEVICE' OR "location_consent_at" IS NOT NULL)
);

CREATE INDEX "idx_prayer_settings_city" ON "prayer_settings"("country_code", "city");
CREATE INDEX "idx_prayer_settings_location_mode" ON "prayer_settings"("location_mode");

CREATE TABLE "prayer_schedule_cache" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "prayer_date" DATE NOT NULL,
  "timezone" VARCHAR(100) NOT NULL,
  "latitude" DECIMAL(9,6) NOT NULL,
  "longitude" DECIMAL(9,6) NOT NULL,
  "calculation_method" "PrayerCalculationMethod" NOT NULL,
  "madhab" "PrayerMadhab" NOT NULL,
  "calculation_version" VARCHAR(80) NOT NULL,
  "schedule" JSONB NOT NULL,
  "fingerprint" CHAR(64) NOT NULL,
  "generated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "prayer_schedule_cache_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "uq_prayer_schedule_user_date" UNIQUE ("user_id", "prayer_date"),
  CONSTRAINT "prayer_schedule_cache_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "prayer_schedule_cache_latitude_range" CHECK ("latitude" BETWEEN -90 AND 90),
  CONSTRAINT "prayer_schedule_cache_longitude_range" CHECK ("longitude" BETWEEN -180 AND 180),
  CONSTRAINT "prayer_schedule_cache_expiry" CHECK ("expires_at" > "generated_at")
);

CREATE INDEX "idx_prayer_schedule_user_date" ON "prayer_schedule_cache"("user_id", "prayer_date");
CREATE INDEX "idx_prayer_schedule_expires" ON "prayer_schedule_cache"("expires_at");

CREATE TABLE "prayer_alert_deliveries" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "prayer_date" DATE NOT NULL,
  "prayer" "PrayerName" NOT NULL,
  "alert_kind" "PrayerAlertKind" NOT NULL,
  "status" "PrayerAlertStatus" NOT NULL DEFAULT 'SCHEDULED',
  "scheduled_for" TIMESTAMPTZ(6) NOT NULL,
  "delivered_at" TIMESTAMPTZ(6),
  "failure_reason" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "prayer_alert_deliveries_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "uq_prayer_alert_delivery" UNIQUE ("user_id", "prayer_date", "prayer", "alert_kind"),
  CONSTRAINT "prayer_alert_deliveries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "prayer_alert_delivered_at_consistency" CHECK ("status" <> 'SENT' OR "delivered_at" IS NOT NULL)
);

CREATE INDEX "idx_prayer_alert_due" ON "prayer_alert_deliveries"("status", "scheduled_for");
CREATE INDEX "idx_prayer_alert_user_date" ON "prayer_alert_deliveries"("user_id", "prayer_date");
