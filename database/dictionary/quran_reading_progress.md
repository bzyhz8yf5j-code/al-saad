# Data Dictionary — `quran_reading_progress`

## Metadata

| Item | Value |
|---|---|
| Database version | DB-1.0 |
| Prisma model | `QuranReadingProgress` |
| Source | `database/prisma/quran-engagement.prisma` |
| Status | Reviewed for DB-1.0 |

## Description

يحفظ آخر موضع قراءة موحد لكل مستخدم لمزامنة الاستمرار بين الأجهزة.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key |
| `user_id` | UUID | Yes | Unique reference to `users.id` |
| `surah_number` | SMALLINT | Yes | Last-read surah |
| `ayah_number` | SMALLINT | Yes | Last-read ayah |
| `page_number` | SMALLINT | Yes | Last-read Mushaf page |
| `last_read_at` | TIMESTAMPTZ(6) | Yes | Actual reading timestamp |
| `updated_at` | TIMESTAMPTZ(6) | Yes | Last database update |

## Relationships and Constraints

- One user has at most one reading-progress record.
- The ayah reference uses (`surah_number`, `ayah_number`) and cannot be deleted while referenced.
- The record is deleted when its user is deleted.
- `user_id` is unique.

## Indexes

- `idx_quran_reading_progress_page`
- `idx_quran_reading_progress_ayah`

## Access Rules

- A user can read and update only their own progress.
- Updates must verify that the supplied page is consistent with the referenced canonical ayah.
- The legacy dictionary name `quran_last_reads` is retained temporarily only as an alias and is not the canonical table.
