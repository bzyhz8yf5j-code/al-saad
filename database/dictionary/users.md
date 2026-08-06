# Data Dictionary — `users`

## Metadata

| Item | Value |
|---|---|
| Database version | DB-1.1 |
| Prisma model | `User` |
| Source | `database/prisma/core/identity.prisma` |
| Status | Reviewed for DB-1.1 |

## Description

يمثل حساب المستخدم الأساسي في منصة السعد، ويضم بيانات تسجيل الدخول والتحقق والأمان واللغة والمنطقة الزمنية وضوابط الخصوصية والتخصيص.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Internal primary key |
| `public_id` | VARCHAR(20) | Yes | Unique public identifier |
| `email` | VARCHAR(255) | No | Email address |
| `normalized_email` | VARCHAR(255) | No | Normalized unique email lookup value |
| `phone` | VARCHAR(30) | No | Verified or pending mobile number |
| `normalized_phone` | VARCHAR(30) | No | Normalized unique phone lookup value |
| `password_hash` | TEXT | No | Bcrypt password hash |
| `status` | `UserStatus` | Yes | Account lifecycle status |
| `email_verified_at` | TIMESTAMPTZ(6) | No | Email ownership verification time |
| `phone_verified_at` | TIMESTAMPTZ(6) | No | Phone ownership verification time |
| `last_login_at` | TIMESTAMPTZ(6) | No | Last successful login time |
| `password_changed_at` | TIMESTAMPTZ(6) | No | Last password change time |
| `failed_login_count` | INTEGER | Yes | Consecutive failed-login counter |
| `locked_until` | TIMESTAMPTZ(6) | No | Temporary account lock expiry |
| `preferred_language` | `LanguageCode` | Yes | Preferred interface/content language |
| `timezone` | VARCHAR(100) | Yes | Valid IANA timezone, default `Asia/Baghdad` |
| `profile_visibility` | `ProfileVisibility` | Yes | `PRIVATE`, `MEMBERS`, or `PUBLIC` |
| `show_full_name` | BOOLEAN | Yes | Permit full-name display under visibility rules |
| `show_birth_date` | BOOLEAN | Yes | Permit birth-date display |
| `show_gender` | BOOLEAN | Yes | Permit gender display |
| `show_country` | BOOLEAN | Yes | Permit country display |
| `show_city` | BOOLEAN | Yes | Permit city display |
| `show_biography` | BOOLEAN | Yes | Permit biography display |
| `allow_direct_messages` | BOOLEAN | Yes | Allow member direct-message requests |
| `allow_group_invites` | BOOLEAN | Yes | Allow group invitation requests |
| `personalization_enabled` | BOOLEAN | Yes | Enable personalized platform suggestions |
| `nearby_mosque_suggestions` | BOOLEAN | Yes | Enable nearby mosque suggestions when location access is available |
| `light_mode_enabled` | BOOLEAN | Yes | Enable وضع السعد الخفيف for reduced data usage |
| `content_suggestions_enabled` | BOOLEAN | Yes | Enable personalized content suggestions |
| `created_at` | TIMESTAMPTZ(6) | Yes | Creation timestamp |
| `updated_at` | TIMESTAMPTZ(6) | Yes | Last update timestamp |
| `deleted_at` | TIMESTAMPTZ(6) | No | Soft-deletion timestamp |

## Relationships

- One user may have one `user_profiles` row.
- One user may have many devices, sessions, roles, security tokens, notifications, audit events, and stored files.
- One user may have one two-factor authentication record and one notification-preference record.

## Constraints and Indexes

- Unique: `public_id`, `email`, `normalized_email`, `phone`, and `normalized_phone`.
- Indexes: status, creation time, deletion time, and profile visibility.
- DB-1.1 fields are applied through `1_db_1_1_profile_privacy/migration.sql`; the DB-1.0 baseline remains immutable.

## Privacy Rules

- Contact details remain private account data and are not controlled by public-profile flags.
- Public or member profile rendering must apply every `show_*` flag before returning profile fields.
- Location-based suggestions store only the preference; device location permission and coordinates are handled separately.
- Privacy and personalization changes are written to `audit_logs`.
