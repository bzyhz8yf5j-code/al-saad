# Data Dictionary — `quran_pages`

## Metadata

| Item | Value |
|---|---|
| Database version | DB-1.0 |
| Prisma model | `QuranPage` |
| Source | `database/prisma/schema.prisma` |
| Status | Reviewed for DB-1.0 |

## Description

المرجع الثابت لصفحات المصحف وتحديد أول وآخر آية في كل صفحة وفق طبعة المصحف المعتمدة.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `page_number` | SMALLINT | Yes | Primary key |
| `start_surah_number` | SMALLINT | Yes | First surah on the page |
| `start_ayah_number` | SMALLINT | Yes | First ayah on the page |
| `end_surah_number` | SMALLINT | Yes | Last surah on the page |
| `end_ayah_number` | SMALLINT | Yes | Last ayah on the page |
| `created_at` | TIMESTAMPTZ(6) | Yes | Import timestamp |

## Relationships and Integrity

- One page contains many `quran_ayahs` rows.
- The expected page count must match the approved Mushaf edition; the current product baseline targets the 604-page Madinah Mushaf dataset.
- Start and end coordinates must resolve to canonical ayahs.
- The table is maintained only through the controlled Quran reference import path.
