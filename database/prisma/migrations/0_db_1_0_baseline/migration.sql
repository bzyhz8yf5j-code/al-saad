-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "SecurityTokenType" AS ENUM ('EMAIL_VERIFICATION', 'PHONE_VERIFICATION', 'PASSWORD_RESET', 'LOGIN_CHALLENGE', 'TWO_FACTOR_CHALLENGE', 'ACCOUNT_RECOVERY');

-- CreateEnum
CREATE TYPE "SecurityTokenStatus" AS ENUM ('ACTIVE', 'USED', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "SettingValueType" AS ENUM ('STRING', 'NUMBER', 'BOOLEAN', 'JSON', 'SECRET');

-- CreateEnum
CREATE TYPE "SettingScope" AS ENUM ('SYSTEM', 'APPLICATION', 'MODULE', 'FEATURE');

-- CreateEnum
CREATE TYPE "FileStorageProvider" AS ENUM ('LOCAL', 'S3', 'CLOUDFLARE_R2', 'AZURE');

-- CreateEnum
CREATE TYPE "FileVisibility" AS ENUM ('PRIVATE', 'PROTECTED', 'PUBLIC');

-- CreateEnum
CREATE TYPE "FileStatus" AS ENUM ('UPLOADING', 'READY', 'FAILED', 'DELETED');

-- CreateEnum
CREATE TYPE "SystemJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SystemJobPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "RecordStatus" AS ENUM ('ACTIVE', 'DISABLED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "LanguageCode" AS ENUM ('ar', 'en', 'tr', 'fr', 'ur', 'id', 'fa', 'es', 'de');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED', 'BLOCKED', 'DEACTIVATED');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'UNSPECIFIED');

-- CreateEnum
CREATE TYPE "DevicePlatform" AS ENUM ('IOS', 'ANDROID', 'WEB', 'MACOS', 'WINDOWS', 'LINUX', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('ACTIVE', 'REVOKED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "RevelationPlace" AS ENUM ('MAKKAH', 'MADINAH');

-- CreateEnum
CREATE TYPE "RiwayahCode" AS ENUM ('hafs_an_asim', 'warsh_an_nafi', 'qalun_an_nafi', 'al_duri', 'shu_bah');

-- CreateEnum
CREATE TYPE "MemorizationPlanStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MemorizationSessionType" AS ENUM ('NEW_MEMORIZATION', 'REVISION', 'RECITATION', 'EXAM');

-- CreateEnum
CREATE TYPE "MemorizationSessionStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'MISSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ReviewPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('SYSTEM', 'SECURITY', 'QURAN', 'MEMORIZATION', 'KHATMAH', 'MESSAGE', 'ANNOUNCEMENT', 'REMINDER');

-- CreateEnum
CREATE TYPE "NotificationPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "actor_id" UUID,
    "module" VARCHAR(100) NOT NULL,
    "action" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(100) NOT NULL,
    "entity_id" VARCHAR(100),
    "request_id" VARCHAR(100),
    "old_values" JSONB,
    "new_values" JSONB,
    "metadata" JSONB,
    "ip_address" VARCHAR(45),
    "user_agent" TEXT,
    "source" VARCHAR(50),
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "email" VARCHAR(255),
    "normalized_email" VARCHAR(255),
    "phone" VARCHAR(30),
    "normalized_phone" VARCHAR(30),
    "password_hash" TEXT,
    "status" "UserStatus" NOT NULL DEFAULT 'PENDING',
    "email_verified_at" TIMESTAMPTZ(6),
    "phone_verified_at" TIMESTAMPTZ(6),
    "last_login_at" TIMESTAMPTZ(6),
    "password_changed_at" TIMESTAMPTZ(6),
    "failed_login_count" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ(6),
    "preferred_language" "LanguageCode" NOT NULL DEFAULT 'ar',
    "timezone" VARCHAR(100) NOT NULL DEFAULT 'Asia/Baghdad',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "display_name" VARCHAR(150),
    "gender" "Gender" NOT NULL DEFAULT 'UNSPECIFIED',
    "birth_date" DATE,
    "country_code" CHAR(2),
    "city" VARCHAR(100),
    "avatar_url" TEXT,
    "biography" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_devices" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "platform" "DevicePlatform" NOT NULL,
    "device_name" VARCHAR(150),
    "device_model" VARCHAR(100),
    "operating_system" VARCHAR(100),
    "os_version" VARCHAR(50),
    "app_version" VARCHAR(50),
    "device_fingerprint" VARCHAR(255),
    "push_token" TEXT,
    "is_trusted" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_ip_address" VARCHAR(45),
    "last_seen_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),

    CONSTRAINT "user_devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "device_id" UUID,
    "status" "SessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "access_token_hash" CHAR(64) NOT NULL,
    "refresh_token_hash" CHAR(64) NOT NULL,
    "ip_address" VARCHAR(45),
    "user_agent" TEXT,
    "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "refresh_expires_at" TIMESTAMPTZ(6) NOT NULL,
    "last_activity_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),
    "revoke_reason" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "priority" "NotificationPriority" NOT NULL DEFAULT 'NORMAL',
    "title" VARCHAR(255) NOT NULL,
    "body" TEXT NOT NULL,
    "icon" VARCHAR(255),
    "image_url" TEXT,
    "action_url" TEXT,
    "action_data" JSONB,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMPTZ(6),
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "archived_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_deliveries" (
    "id" UUID NOT NULL,
    "notification_id" UUID NOT NULL,
    "device_id" UUID,
    "channel" VARCHAR(30) NOT NULL,
    "provider" VARCHAR(50),
    "provider_ref" VARCHAR(255),
    "status" VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "sent_at" TIMESTAMPTZ(6),
    "delivered_at" TIMESTAMPTZ(6),
    "failed_at" TIMESTAMPTZ(6),
    "failure_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_preferences" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "push_enabled" BOOLEAN NOT NULL DEFAULT true,
    "email_enabled" BOOLEAN NOT NULL DEFAULT true,
    "sms_enabled" BOOLEAN NOT NULL DEFAULT false,
    "in_app_enabled" BOOLEAN NOT NULL DEFAULT true,
    "quran_reminders" BOOLEAN NOT NULL DEFAULT true,
    "memorization_reminders" BOOLEAN NOT NULL DEFAULT true,
    "khatmah_reminders" BOOLEAN NOT NULL DEFAULT true,
    "security_alerts" BOOLEAN NOT NULL DEFAULT true,
    "announcements" BOOLEAN NOT NULL DEFAULT true,
    "marketing_messages" BOOLEAN NOT NULL DEFAULT false,
    "quiet_hours_enabled" BOOLEAN NOT NULL DEFAULT false,
    "quiet_hours_start" TIME(0),
    "quiet_hours_end" TIME(0),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name_ar" VARCHAR(150) NOT NULL,
    "name_en" VARCHAR(150),
    "description" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "code" VARCHAR(100) NOT NULL,
    "module" VARCHAR(50) NOT NULL,
    "name_ar" VARCHAR(150) NOT NULL,
    "name_en" VARCHAR(150),
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "assigned_by" UUID,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6),

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "security_tokens" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID,
    "type" "SecurityTokenType" NOT NULL,
    "status" "SecurityTokenStatus" NOT NULL DEFAULT 'ACTIVE',
    "token_hash" CHAR(64) NOT NULL,
    "target" VARCHAR(255),
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 5,
    "ip_address" VARCHAR(45),
    "user_agent" TEXT,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "used_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "security_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "two_factor_authentication" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "secret_encrypted" TEXT NOT NULL,
    "recovery_codes" JSONB,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "enabled_at" TIMESTAMPTZ(6),
    "disabled_at" TIMESTAMPTZ(6),
    "last_used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "two_factor_authentication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_attempts" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "identifier_hash" CHAR(64) NOT NULL,
    "was_successful" BOOLEAN NOT NULL,
    "failure_reason" VARCHAR(100),
    "ip_address" VARCHAR(45),
    "user_agent" TEXT,
    "attempted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_settings" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "key" VARCHAR(150) NOT NULL,
    "scope" "SettingScope" NOT NULL DEFAULT 'SYSTEM',
    "module" VARCHAR(100),
    "value_type" "SettingValueType" NOT NULL,
    "string_value" TEXT,
    "number_value" DECIMAL(20,6),
    "boolean_value" BOOLEAN,
    "json_value" JSONB,
    "encrypted_value" TEXT,
    "name_ar" VARCHAR(200) NOT NULL,
    "name_en" VARCHAR(200),
    "description" TEXT,
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "is_editable" BOOLEAN NOT NULL DEFAULT true,
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "validation_rules" JSONB,
    "default_value" JSONB,
    "updated_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_setting_history" (
    "id" UUID NOT NULL,
    "setting_key" VARCHAR(150) NOT NULL,
    "old_value" JSONB,
    "new_value" JSONB,
    "changed_by_id" UUID,
    "reason" TEXT,
    "request_id" VARCHAR(100),
    "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_setting_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stored_files" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "owner_id" UUID,
    "provider" "FileStorageProvider" NOT NULL,
    "visibility" "FileVisibility" NOT NULL DEFAULT 'PRIVATE',
    "status" "FileStatus" NOT NULL DEFAULT 'UPLOADING',
    "bucket" VARCHAR(100) NOT NULL,
    "object_key" VARCHAR(500) NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(150) NOT NULL,
    "extension" VARCHAR(20),
    "size_bytes" BIGINT NOT NULL,
    "sha256" CHAR(64) NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "duration_sec" INTEGER,
    "metadata" JSONB,
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "stored_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_jobs" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "type" VARCHAR(100) NOT NULL,
    "queue" VARCHAR(100) NOT NULL DEFAULT 'default',
    "status" "SystemJobStatus" NOT NULL DEFAULT 'PENDING',
    "priority" "SystemJobPriority" NOT NULL DEFAULT 'NORMAL',
    "payload" JSONB,
    "result" JSONB,
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "available_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "failed_at" TIMESTAMPTZ(6),
    "failure_reason" TEXT,
    "locked_by" VARCHAR(150),
    "locked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "system_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_reciters" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "name_ar" VARCHAR(150) NOT NULL,
    "name_en" VARCHAR(150),
    "country_code" CHAR(2),
    "biography" TEXT,
    "image_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_reciters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_recitations" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "reciter_id" UUID NOT NULL,
    "surah_number" SMALLINT NOT NULL,
    "riwayah_code" VARCHAR(50) NOT NULL DEFAULT 'hafs_an_asim',
    "audio_url" TEXT NOT NULL,
    "duration_sec" INTEGER,
    "audio_hash" CHAR(64),
    "bitrate_kbps" SMALLINT,
    "file_size" BIGINT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_recitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_bookmarks" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "surah_number" SMALLINT NOT NULL,
    "ayah_number" SMALLINT NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "quran_bookmarks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_reading_progress" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "surah_number" SMALLINT NOT NULL,
    "ayah_number" SMALLINT NOT NULL,
    "page_number" SMALLINT NOT NULL,
    "last_read_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_reading_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_integrity_checks" (
    "id" UUID NOT NULL,
    "scope" VARCHAR(30) NOT NULL,
    "reference_key" VARCHAR(100) NOT NULL,
    "expected_hash" CHAR(64) NOT NULL,
    "actual_hash" CHAR(64) NOT NULL,
    "is_valid" BOOLEAN NOT NULL,
    "source_version" VARCHAR(50),
    "checked_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "incident_ref" VARCHAR(50),
    "notes" TEXT,

    CONSTRAINT "quran_integrity_checks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_data_sources" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "source_type" VARCHAR(30) NOT NULL,
    "version" VARCHAR(50) NOT NULL,
    "source_url" TEXT,
    "file_hash" CHAR(64) NOT NULL,
    "is_approved" BOOLEAN NOT NULL DEFAULT false,
    "approved_by" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "imported_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_data_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_memorization_plans" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "start_surah" SMALLINT NOT NULL,
    "start_ayah" SMALLINT NOT NULL DEFAULT 1,
    "end_surah" SMALLINT NOT NULL,
    "end_ayah" SMALLINT,
    "target_months" SMALLINT NOT NULL,
    "completed_percent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "status" "MemorizationPlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "target_end_date" DATE,
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_memorization_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_memorization_sessions" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "plan_id" UUID,
    "teacher_id" UUID,
    "session_type" "MemorizationSessionType" NOT NULL,
    "status" "MemorizationSessionStatus" NOT NULL DEFAULT 'SCHEDULED',
    "surah_number" SMALLINT NOT NULL,
    "from_ayah" SMALLINT NOT NULL,
    "to_ayah" SMALLINT NOT NULL,
    "scheduled_at" TIMESTAMPTZ(6),
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "duration_minutes" INTEGER,
    "accuracy_score" DECIMAL(5,2),
    "fluency_score" DECIMAL(5,2),
    "tajweed_score" DECIMAL(5,2),
    "final_grade" DECIMAL(5,2),
    "mistakes_count" INTEGER NOT NULL DEFAULT 0,
    "prompts_count" INTEGER NOT NULL DEFAULT 0,
    "teacher_notes" TEXT,
    "student_notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_memorization_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_review_schedule" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "user_id" UUID NOT NULL,
    "plan_id" UUID,
    "surah_number" SMALLINT NOT NULL,
    "from_ayah" SMALLINT NOT NULL,
    "to_ayah" SMALLINT NOT NULL,
    "scheduled_date" DATE NOT NULL,
    "priority" "ReviewPriority" NOT NULL DEFAULT 'NORMAL',
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "completed_at" TIMESTAMPTZ(6),
    "repetition" INTEGER NOT NULL DEFAULT 1,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_review_schedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tafsir_sources" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name_ar" VARCHAR(150) NOT NULL,
    "name_en" VARCHAR(150),
    "author" VARCHAR(150),
    "language" VARCHAR(20) NOT NULL,
    "license" VARCHAR(100),
    "website" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tafsir_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tafsir_entries" (
    "id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "surah_number" SMALLINT NOT NULL,
    "ayah_number" SMALLINT NOT NULL,
    "language" VARCHAR(20) NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tafsir_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_translations" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "language_code" VARCHAR(20) NOT NULL,
    "language_name" VARCHAR(100) NOT NULL,
    "translator" VARCHAR(150) NOT NULL,
    "version" VARCHAR(50),
    "license" VARCHAR(100),
    "website" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_translation_entries" (
    "id" UUID NOT NULL,
    "translation_id" UUID NOT NULL,
    "surah_number" SMALLINT NOT NULL,
    "ayah_number" SMALLINT NOT NULL,
    "translated_text" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_translation_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quran_surahs" (
    "surah_number" SMALLINT NOT NULL,
    "name_ar" VARCHAR(100) NOT NULL,
    "name_en" VARCHAR(100),
    "revelation_place" VARCHAR(10) NOT NULL,
    "verses_count" SMALLINT NOT NULL,
    "revelation_order" SMALLINT,
    "has_bismillah" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quran_surahs_pkey" PRIMARY KEY ("surah_number")
);

-- CreateTable
CREATE TABLE "quran_ayahs" (
    "surah_number" SMALLINT NOT NULL,
    "ayah_number" SMALLINT NOT NULL,
    "global_number" INTEGER NOT NULL,
    "uthmani_text" TEXT NOT NULL,
    "simple_text" TEXT,
    "text_hash" CHAR(64) NOT NULL,
    "juz_number" SMALLINT NOT NULL,
    "hizb_number" SMALLINT NOT NULL,
    "page_number" SMALLINT NOT NULL,
    "sajdah_type" VARCHAR(20),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quran_ayahs_pkey" PRIMARY KEY ("surah_number","ayah_number")
);

-- CreateTable
CREATE TABLE "quran_juz" (
    "juz_number" SMALLINT NOT NULL,
    "start_surah_number" SMALLINT NOT NULL,
    "start_ayah_number" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quran_juz_pkey" PRIMARY KEY ("juz_number")
);

-- CreateTable
CREATE TABLE "quran_hizb" (
    "hizb_number" SMALLINT NOT NULL,
    "juz_number" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quran_hizb_pkey" PRIMARY KEY ("hizb_number")
);

-- CreateTable
CREATE TABLE "quran_pages" (
    "page_number" SMALLINT NOT NULL,
    "start_surah_number" SMALLINT NOT NULL,
    "start_ayah_number" SMALLINT NOT NULL,
    "end_surah_number" SMALLINT NOT NULL,
    "end_ayah_number" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quran_pages_pkey" PRIMARY KEY ("page_number")
);

-- CreateIndex
CREATE UNIQUE INDEX "audit_logs_public_id_key" ON "audit_logs"("public_id");

-- CreateIndex
CREATE INDEX "idx_audit_logs_actor_time" ON "audit_logs"("actor_id", "occurred_at");

-- CreateIndex
CREATE INDEX "idx_audit_logs_module_action" ON "audit_logs"("module", "action", "occurred_at");

-- CreateIndex
CREATE INDEX "idx_audit_logs_entity" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "idx_audit_logs_request" ON "audit_logs"("request_id");

-- CreateIndex
CREATE INDEX "idx_audit_logs_occurred_at" ON "audit_logs"("occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "users_public_id_key" ON "users"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_normalized_email_key" ON "users"("normalized_email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "users_normalized_phone_key" ON "users"("normalized_phone");

-- CreateIndex
CREATE INDEX "idx_users_status" ON "users"("status");

-- CreateIndex
CREATE INDEX "idx_users_created_at" ON "users"("created_at");

-- CreateIndex
CREATE INDEX "idx_users_deleted_at" ON "users"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_public_id_key" ON "user_profiles"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_user_id_key" ON "user_profiles"("user_id");

-- CreateIndex
CREATE INDEX "idx_user_profiles_full_name" ON "user_profiles"("full_name");

-- CreateIndex
CREATE INDEX "idx_user_profiles_location" ON "user_profiles"("country_code", "city");

-- CreateIndex
CREATE UNIQUE INDEX "user_devices_public_id_key" ON "user_devices"("public_id");

-- CreateIndex
CREATE INDEX "idx_user_devices_user_active" ON "user_devices"("user_id", "is_active");

-- CreateIndex
CREATE INDEX "idx_user_devices_platform" ON "user_devices"("platform");

-- CreateIndex
CREATE INDEX "idx_user_devices_last_seen" ON "user_devices"("last_seen_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_device_fingerprint" ON "user_devices"("user_id", "device_fingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_public_id_key" ON "user_sessions"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_refresh_token_hash_key" ON "user_sessions"("refresh_token_hash");

-- CreateIndex
CREATE INDEX "idx_user_sessions_user_status" ON "user_sessions"("user_id", "status");

-- CreateIndex
CREATE INDEX "idx_user_sessions_device" ON "user_sessions"("device_id");

-- CreateIndex
CREATE INDEX "idx_user_sessions_expires_at" ON "user_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "idx_user_sessions_refresh_expires" ON "user_sessions"("refresh_expires_at");

-- CreateIndex
CREATE INDEX "idx_user_sessions_last_activity" ON "user_sessions"("last_activity_at");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_public_id_key" ON "notifications"("public_id");

-- CreateIndex
CREATE INDEX "idx_notifications_user_read" ON "notifications"("user_id", "is_read", "created_at");

-- CreateIndex
CREATE INDEX "idx_notifications_user_archived" ON "notifications"("user_id", "is_archived", "created_at");

-- CreateIndex
CREATE INDEX "idx_notifications_type_created" ON "notifications"("type", "created_at");

-- CreateIndex
CREATE INDEX "idx_notifications_priority_created" ON "notifications"("priority", "created_at");

-- CreateIndex
CREATE INDEX "idx_notifications_expires_at" ON "notifications"("expires_at");

-- CreateIndex
CREATE INDEX "idx_notifications_deleted_at" ON "notifications"("deleted_at");

-- CreateIndex
CREATE INDEX "idx_notification_deliveries_notification" ON "notification_deliveries"("notification_id");

-- CreateIndex
CREATE INDEX "idx_notification_deliveries_device" ON "notification_deliveries"("device_id");

-- CreateIndex
CREATE INDEX "idx_notification_deliveries_status" ON "notification_deliveries"("status", "created_at");

-- CreateIndex
CREATE INDEX "idx_notification_deliveries_provider_ref" ON "notification_deliveries"("provider_ref");

-- CreateIndex
CREATE UNIQUE INDEX "notification_preferences_user_id_key" ON "notification_preferences"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_public_id_key" ON "roles"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

-- CreateIndex
CREATE INDEX "idx_roles_code" ON "roles"("code");

-- CreateIndex
CREATE INDEX "idx_roles_active" ON "roles"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_public_id_key" ON "permissions"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");

-- CreateIndex
CREATE INDEX "idx_permissions_module" ON "permissions"("module");

-- CreateIndex
CREATE INDEX "idx_permissions_code" ON "permissions"("code");

-- CreateIndex
CREATE INDEX "idx_role_permissions_permission" ON "role_permissions"("permission_id");

-- CreateIndex
CREATE INDEX "idx_user_roles_role" ON "user_roles"("role_id");

-- CreateIndex
CREATE INDEX "idx_user_roles_assigned_by" ON "user_roles"("assigned_by");

-- CreateIndex
CREATE UNIQUE INDEX "security_tokens_public_id_key" ON "security_tokens"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "security_tokens_token_hash_key" ON "security_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "idx_security_tokens_user_type_status" ON "security_tokens"("user_id", "type", "status");

-- CreateIndex
CREATE INDEX "idx_security_tokens_target_type" ON "security_tokens"("target", "type");

-- CreateIndex
CREATE INDEX "idx_security_tokens_expires_at" ON "security_tokens"("expires_at");

-- CreateIndex
CREATE INDEX "idx_security_tokens_status_created" ON "security_tokens"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "two_factor_authentication_public_id_key" ON "two_factor_authentication"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "two_factor_authentication_user_id_key" ON "two_factor_authentication"("user_id");

-- CreateIndex
CREATE INDEX "idx_two_factor_authentication_enabled" ON "two_factor_authentication"("is_enabled");

-- CreateIndex
CREATE INDEX "idx_login_attempts_identifier_time" ON "login_attempts"("identifier_hash", "attempted_at");

-- CreateIndex
CREATE INDEX "idx_login_attempts_user_time" ON "login_attempts"("user_id", "attempted_at");

-- CreateIndex
CREATE INDEX "idx_login_attempts_ip_time" ON "login_attempts"("ip_address", "attempted_at");

-- CreateIndex
CREATE INDEX "idx_login_attempts_result_time" ON "login_attempts"("was_successful", "attempted_at");

-- CreateIndex
CREATE UNIQUE INDEX "platform_settings_public_id_key" ON "platform_settings"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "platform_settings_key_key" ON "platform_settings"("key");

-- CreateIndex
CREATE INDEX "idx_platform_settings_scope_module" ON "platform_settings"("scope", "module");

-- CreateIndex
CREATE INDEX "idx_platform_settings_public" ON "platform_settings"("is_public");

-- CreateIndex
CREATE INDEX "idx_platform_settings_updated_by" ON "platform_settings"("updated_by_id");

-- CreateIndex
CREATE INDEX "idx_platform_setting_history_key" ON "platform_setting_history"("setting_key", "changed_at");

-- CreateIndex
CREATE INDEX "idx_platform_setting_history_actor" ON "platform_setting_history"("changed_by_id", "changed_at");

-- CreateIndex
CREATE UNIQUE INDEX "stored_files_public_id_key" ON "stored_files"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "stored_files_object_key_key" ON "stored_files"("object_key");

-- CreateIndex
CREATE INDEX "idx_stored_files_owner" ON "stored_files"("owner_id");

-- CreateIndex
CREATE INDEX "idx_stored_files_visibility" ON "stored_files"("visibility");

-- CreateIndex
CREATE INDEX "idx_stored_files_status" ON "stored_files"("status");

-- CreateIndex
CREATE INDEX "idx_stored_files_uploaded" ON "stored_files"("uploaded_at");

-- CreateIndex
CREATE INDEX "idx_stored_files_deleted" ON "stored_files"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "system_jobs_public_id_key" ON "system_jobs"("public_id");

-- CreateIndex
CREATE INDEX "idx_system_jobs_queue_execution" ON "system_jobs"("queue", "status", "priority", "available_at");

-- CreateIndex
CREATE INDEX "idx_system_jobs_type_status" ON "system_jobs"("type", "status");

-- CreateIndex
CREATE INDEX "idx_system_jobs_locked_at" ON "system_jobs"("locked_at");

-- CreateIndex
CREATE INDEX "idx_system_jobs_created_at" ON "system_jobs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "quran_reciters_public_id_key" ON "quran_reciters"("public_id");

-- CreateIndex
CREATE INDEX "idx_quran_reciters_name_ar" ON "quran_reciters"("name_ar");

-- CreateIndex
CREATE INDEX "idx_quran_reciters_active" ON "quran_reciters"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "quran_recitations_public_id_key" ON "quran_recitations"("public_id");

-- CreateIndex
CREATE INDEX "idx_quran_recitations_surah" ON "quran_recitations"("surah_number");

-- CreateIndex
CREATE INDEX "idx_quran_recitations_riwayah" ON "quran_recitations"("riwayah_code");

-- CreateIndex
CREATE INDEX "idx_quran_recitations_active" ON "quran_recitations"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "uq_quran_recitation" ON "quran_recitations"("reciter_id", "surah_number", "riwayah_code");

-- CreateIndex
CREATE UNIQUE INDEX "quran_bookmarks_public_id_key" ON "quran_bookmarks"("public_id");

-- CreateIndex
CREATE INDEX "idx_quran_bookmarks_user" ON "quran_bookmarks"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_quran_bookmarks_ayah" ON "quran_bookmarks"("surah_number", "ayah_number");

-- CreateIndex
CREATE INDEX "idx_quran_bookmarks_user_ayah_active" ON "quran_bookmarks"("user_id", "surah_number", "ayah_number", "deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "quran_reading_progress_user_id_key" ON "quran_reading_progress"("user_id");

-- CreateIndex
CREATE INDEX "idx_quran_reading_progress_page" ON "quran_reading_progress"("page_number");

-- CreateIndex
CREATE INDEX "idx_quran_reading_progress_ayah" ON "quran_reading_progress"("surah_number", "ayah_number");

-- CreateIndex
CREATE INDEX "idx_quran_integrity_status" ON "quran_integrity_checks"("is_valid", "checked_at");

-- CreateIndex
CREATE INDEX "idx_quran_integrity_reference" ON "quran_integrity_checks"("scope", "reference_key");

-- CreateIndex
CREATE UNIQUE INDEX "quran_data_sources_public_id_key" ON "quran_data_sources"("public_id");

-- CreateIndex
CREATE INDEX "idx_quran_data_sources_approved" ON "quran_data_sources"("is_approved");

-- CreateIndex
CREATE INDEX "idx_quran_data_sources_version" ON "quran_data_sources"("source_type", "version");

-- CreateIndex
CREATE UNIQUE INDEX "quran_memorization_plans_public_id_key" ON "quran_memorization_plans"("public_id");

-- CreateIndex
CREATE INDEX "idx_quran_memorization_plans_user_status" ON "quran_memorization_plans"("user_id", "status");

-- CreateIndex
CREATE INDEX "idx_quran_memorization_plans_target_end" ON "quran_memorization_plans"("target_end_date");

-- CreateIndex
CREATE UNIQUE INDEX "quran_memorization_sessions_public_id_key" ON "quran_memorization_sessions"("public_id");

-- CreateIndex
CREATE INDEX "idx_quran_memorization_sessions_user" ON "quran_memorization_sessions"("user_id", "completed_at");

-- CreateIndex
CREATE INDEX "idx_quran_memorization_sessions_teacher" ON "quran_memorization_sessions"("teacher_id", "scheduled_at");

-- CreateIndex
CREATE INDEX "idx_quran_memorization_sessions_plan" ON "quran_memorization_sessions"("plan_id");

-- CreateIndex
CREATE INDEX "idx_quran_memorization_sessions_surah" ON "quran_memorization_sessions"("surah_number");

-- CreateIndex
CREATE INDEX "idx_quran_memorization_sessions_schedule" ON "quran_memorization_sessions"("status", "scheduled_at");

-- CreateIndex
CREATE UNIQUE INDEX "quran_review_schedule_public_id_key" ON "quran_review_schedule"("public_id");

-- CreateIndex
CREATE INDEX "idx_quran_review_schedule_user_date" ON "quran_review_schedule"("user_id", "scheduled_date");

-- CreateIndex
CREATE INDEX "idx_quran_review_schedule_status" ON "quran_review_schedule"("is_completed", "scheduled_date");

-- CreateIndex
CREATE INDEX "idx_quran_review_schedule_priority" ON "quran_review_schedule"("priority", "scheduled_date");

-- CreateIndex
CREATE INDEX "idx_quran_review_schedule_plan" ON "quran_review_schedule"("plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "tafsir_sources_public_id_key" ON "tafsir_sources"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "tafsir_sources_code_key" ON "tafsir_sources"("code");

-- CreateIndex
CREATE INDEX "idx_tafsir_sources_language" ON "tafsir_sources"("language");

-- CreateIndex
CREATE INDEX "idx_tafsir_sources_active" ON "tafsir_sources"("is_active");

-- CreateIndex
CREATE INDEX "idx_tafsir_entry_ayah" ON "tafsir_entries"("surah_number", "ayah_number");

-- CreateIndex
CREATE INDEX "idx_tafsir_entry_language" ON "tafsir_entries"("language");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tafsir_entry" ON "tafsir_entries"("source_id", "surah_number", "ayah_number", "language");

-- CreateIndex
CREATE UNIQUE INDEX "quran_translations_public_id_key" ON "quran_translations"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "quran_translations_code_key" ON "quran_translations"("code");

-- CreateIndex
CREATE INDEX "idx_quran_translations_language" ON "quran_translations"("language_code");

-- CreateIndex
CREATE INDEX "idx_quran_translations_active" ON "quran_translations"("is_active");

-- CreateIndex
CREATE INDEX "idx_quran_translation_entries_surah" ON "quran_translation_entries"("surah_number");

-- CreateIndex
CREATE INDEX "idx_quran_translation_entries_ayah" ON "quran_translation_entries"("ayah_number");

-- CreateIndex
CREATE UNIQUE INDEX "uq_quran_translation_entry" ON "quran_translation_entries"("translation_id", "surah_number", "ayah_number");

-- CreateIndex
CREATE INDEX "idx_quran_surahs_name_ar" ON "quran_surahs"("name_ar");

-- CreateIndex
CREATE UNIQUE INDEX "quran_ayahs_global_number_key" ON "quran_ayahs"("global_number");

-- CreateIndex
CREATE INDEX "idx_quran_ayahs_juz" ON "quran_ayahs"("juz_number");

-- CreateIndex
CREATE INDEX "idx_quran_ayahs_hizb" ON "quran_ayahs"("hizb_number");

-- CreateIndex
CREATE INDEX "idx_quran_ayahs_page" ON "quran_ayahs"("page_number");

-- CreateIndex
CREATE INDEX "idx_quran_hizb_juz" ON "quran_hizb"("juz_number");

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_devices" ADD CONSTRAINT "user_devices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "user_devices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "user_devices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_tokens" ADD CONSTRAINT "security_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "two_factor_authentication" ADD CONSTRAINT "two_factor_authentication_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "login_attempts" ADD CONSTRAINT "login_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_recitations" ADD CONSTRAINT "quran_recitations_reciter_id_fkey" FOREIGN KEY ("reciter_id") REFERENCES "quran_reciters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_recitations" ADD CONSTRAINT "quran_recitations_surah_number_fkey" FOREIGN KEY ("surah_number") REFERENCES "quran_surahs"("surah_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_bookmarks" ADD CONSTRAINT "quran_bookmarks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_bookmarks" ADD CONSTRAINT "quran_bookmarks_surah_number_ayah_number_fkey" FOREIGN KEY ("surah_number", "ayah_number") REFERENCES "quran_ayahs"("surah_number", "ayah_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_reading_progress" ADD CONSTRAINT "quran_reading_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_reading_progress" ADD CONSTRAINT "quran_reading_progress_surah_number_ayah_number_fkey" FOREIGN KEY ("surah_number", "ayah_number") REFERENCES "quran_ayahs"("surah_number", "ayah_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_memorization_sessions" ADD CONSTRAINT "quran_memorization_sessions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "quran_memorization_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_review_schedule" ADD CONSTRAINT "quran_review_schedule_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "quran_memorization_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tafsir_entries" ADD CONSTRAINT "tafsir_entries_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "tafsir_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tafsir_entries" ADD CONSTRAINT "tafsir_entries_surah_number_ayah_number_fkey" FOREIGN KEY ("surah_number", "ayah_number") REFERENCES "quran_ayahs"("surah_number", "ayah_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_translation_entries" ADD CONSTRAINT "quran_translation_entries_translation_id_fkey" FOREIGN KEY ("translation_id") REFERENCES "quran_translations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_translation_entries" ADD CONSTRAINT "quran_translation_entries_surah_number_ayah_number_fkey" FOREIGN KEY ("surah_number", "ayah_number") REFERENCES "quran_ayahs"("surah_number", "ayah_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_ayahs" ADD CONSTRAINT "quran_ayahs_surah_number_fkey" FOREIGN KEY ("surah_number") REFERENCES "quran_surahs"("surah_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_ayahs" ADD CONSTRAINT "quran_ayahs_juz_number_fkey" FOREIGN KEY ("juz_number") REFERENCES "quran_juz"("juz_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_ayahs" ADD CONSTRAINT "quran_ayahs_hizb_number_fkey" FOREIGN KEY ("hizb_number") REFERENCES "quran_hizb"("hizb_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quran_ayahs" ADD CONSTRAINT "quran_ayahs_page_number_fkey" FOREIGN KEY ("page_number") REFERENCES "quran_pages"("page_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================
-- Al-Saad DB-1.0 custom PostgreSQL controls
-- ============================================================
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
