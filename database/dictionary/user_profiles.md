# Data Dictionary — `user_profiles`

## Metadata

| Item | Value |
|---|---|
| Project | Al-Saad Platform |
| Database version | DB-1.2 |
| Prisma model | `UserProfile` |
| Source | `database/prisma/core/identity.prisma` |
| Status | Active |

## Description

يحفظ الملف الشخصي وبيانات العرض والتخصيص للمستخدم، مع ربط صورة الملف بملف مملوك للمستخدم داخل مخزن المنصة.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key; generated UUID |
| `public_id` | VARCHAR(20) | Yes | Unique public identifier |
| `user_id` | UUID | Yes | Unique reference to `users.id` |
| `avatar_file_id` | UUID | No | Unique reference to the currently owned profile-avatar file |
| `full_name` | VARCHAR(255) | Yes | Full name, exposed only when privacy settings allow it |
| `display_name` | VARCHAR(150) | No | Preferred public display name |
| `gender` | Gender enum | Yes | Defaults to `UNSPECIFIED` |
| `birth_date` | DATE | No | Date of birth |
| `country_code` | CHAR(2) | No | ISO country code |
| `city` | VARCHAR(100) | No | City name |
| `avatar_url` | TEXT | No | Legacy compatibility field; new avatar changes use `avatar_file_id` |
| `biography` | TEXT | No | User biography |
| `created_at` | TIMESTAMPTZ(6) | Yes | Creation timestamp |
| `updated_at` | TIMESTAMPTZ(6) | Yes | Last update timestamp |

## Relationships

- One-to-one with `users` through `user_id`.
- Optional one-to-one relation with `stored_files` through `avatar_file_id`.
- Profile is deleted automatically when its user is deleted.
- Deleting a stored-file row sets `avatar_file_id` to null.

## Constraints

- `public_id` is unique.
- `user_id` is unique, enforcing one profile per user.
- `avatar_file_id` is unique, preventing one stored file from serving as multiple profile avatars.
- Runtime integrity requires the avatar file owner to match `user_id` and the file to be active and ready.

## Indexes

- `idx_user_profiles_full_name`
- `idx_user_profiles_location` on `country_code, city`
- `idx_user_profiles_avatar_file` on `avatar_file_id`

## DB-1.2 Review Checklist

- [x] Privacy rules enforced on member-profile rendering.
- [x] Avatar file ownership stored as a database relation.
- [x] Replacement and removal retire the old stored file.
- [x] JPEG, PNG, and WebP signatures validated at upload.
- [x] Backup and restore integrity check added.
- [ ] Add production thumbnail generation and metadata stripping.
