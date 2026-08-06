# Data Dictionary — `quran_juz`

## Metadata

| Item | Value |
|---|---|
| Database version | DB-1.0 |
| Prisma model | `QuranJuz` |
| Source | `database/prisma/schema.prisma` |
| Status | Reviewed for DB-1.0 |

## Description

المرجع الثابت لأجزاء القرآن الثلاثين ونقطة بداية كل جزء.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `juz_number` | SMALLINT | Yes | Primary key, range 1–30 |
| `start_surah_number` | SMALLINT | Yes | Starting surah number |
| `start_ayah_number` | SMALLINT | Yes | Starting ayah number |
| `created_at` | TIMESTAMPTZ(6) | Yes | Import timestamp |

## Relationships and Integrity

- One juz contains many `quran_ayahs` rows.
- Exactly 30 rows are expected.
- Start coordinates must exist in `quran_ayahs` after the canonical Quran seed completes.
- The table is maintained only through the controlled Quran reference import path.
