# Data Dictionary — `quran_bookmarks`

## Metadata

| Item | Value |
|---|---|
| Database version | DB-1.0 |
| Prisma model | `QuranBookmark` |
| Source | `database/prisma/quran-engagement.prisma` |
| Status | Reviewed for DB-1.0 |

## Description

يحفظ العلامات المرجعية وملاحظات القراءة الخاصة بالمستخدم مع دعم الحذف الناعم والمزامنة بين الأجهزة.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key |
| `public_id` | VARCHAR(20) | Yes | Unique public identifier |
| `user_id` | UUID | Yes | Reference to `users.id` |
| `surah_number` | SMALLINT | Yes | Referenced surah number |
| `ayah_number` | SMALLINT | Yes | Referenced ayah number |
| `note` | TEXT | No | Private user note |
| `created_at` | TIMESTAMPTZ(6) | Yes | Creation timestamp |
| `deleted_at` | TIMESTAMPTZ(6) | No | Soft-deletion timestamp |

## Relationships

- Many bookmarks belong to one user.
- Each bookmark references one canonical ayah.
- A bookmark is deleted when its user is deleted.
- Canonical ayahs cannot be deleted while referenced.

## Constraints and Indexes

- `public_id` is unique.
- `idx_quran_bookmarks_user`
- `idx_quran_bookmarks_ayah`
- `idx_quran_bookmarks_user_ayah_active`

## Access Rules

- Users may access only their own bookmarks and notes.
- Active duplicate prevention is enforced in application logic using `deleted_at` because bookmarks use soft deletion.
- Restoring a deleted bookmark is preferred over creating a duplicate row.
