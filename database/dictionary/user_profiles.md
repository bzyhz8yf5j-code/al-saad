# Data Dictionary — `user_profiles`

## Metadata

| Item | Value |
|---|---|
| Project | Al-Saad Platform |
| Database version | DB-1.0 |
| Prisma model | `UserProfile` |
| Source | `database/prisma/core/identity.prisma` |
| Status | Draft for DB-1.0 completion |

## Description

يحفظ الملف الشخصي وبيانات العرض والتخصيص للمستخدم.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key; generated UUID |
| `public_id` | VARCHAR(20) | Yes | Unique public identifier |
| `user_id` | UUID | Yes | Unique reference to `users.id` |
| `full_name` | VARCHAR(255) | Yes | Full legal or display name |
| `display_name` | VARCHAR(150) | No | Preferred public display name |
| `gender` | Gender enum | Yes | Defaults to `UNSPECIFIED` |
| `birth_date` | DATE | No | Date of birth |
| `country_code` | CHAR(2) | No | ISO country code |
| `city` | VARCHAR(100) | No | City name |
| `avatar_url` | TEXT | No | Avatar resource URL |
| `biography` | TEXT | No | User biography |
| `created_at` | TIMESTAMPTZ(6) | Yes | Creation timestamp |
| `updated_at` | TIMESTAMPTZ(6) | Yes | Last update timestamp |

## Relationships

- One-to-one with `users` through `user_id`.
- Profile is deleted automatically when its user is deleted.

## Constraints

- `public_id` is unique.
- `user_id` is unique, enforcing one profile per user.

## Indexes

- `idx_user_profiles_full_name`
- `idx_user_profiles_location` on `country_code, city`

## DB-1.0 Review Checklist

- [ ] Validate birth-date and gender privacy rules.
- [ ] Confirm location fields required for nearby-mosque personalization.
- [ ] Review avatar storage strategy before production.
- [ ] Verify migration output in PostgreSQL.
