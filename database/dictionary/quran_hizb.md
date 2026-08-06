# Data Dictionary — `quran_hizb`

## Metadata

| Item | Value |
|---|---|
| Database version | DB-1.0 |
| Prisma model | `QuranHizb` |
| Source | `database/prisma/schema.prisma` |
| Status | Reviewed for DB-1.0 |

## Description

المرجع الثابت لأحزاب القرآن وربط كل حزب بجزئه.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `hizb_number` | SMALLINT | Yes | Primary key, range 1–60 |
| `juz_number` | SMALLINT | Yes | Juz number containing the hizb |
| `created_at` | TIMESTAMPTZ(6) | Yes | Import timestamp |

## Relationships and Indexes

- One hizb contains many `quran_ayahs` rows.
- Index: `idx_quran_hizb_juz`.

## Integrity Rules

- Exactly 60 rows are expected.
- `juz_number` must be in the range 1–30.
- The table is maintained only through the controlled Quran reference import path.
