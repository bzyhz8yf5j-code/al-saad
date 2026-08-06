# Data Dictionary — `quran_surahs`

## Metadata

| Item | Value |
|---|---|
| Database version | DB-1.0 |
| Prisma model | `QuranSurah` |
| Source | `database/prisma/schema.prisma` |
| Status | Reviewed for DB-1.0 |

## Description

المرجع الثابت لسور القرآن الكريم. تُحمّل بياناته من مصدر قرآني موثوق ولا تُدار من لوحة الإدارة العامة.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `surah_number` | SMALLINT | Yes | Primary key, range 1–114 |
| `name_ar` | VARCHAR(100) | Yes | Arabic surah name |
| `name_en` | VARCHAR(100) | No | English surah name |
| `revelation_place` | VARCHAR(10) | Yes | Controlled value such as Meccan or Medinan |
| `verses_count` | SMALLINT | Yes | Canonical ayah count |
| `revelation_order` | SMALLINT | No | Revelation order when supplied by the approved dataset |
| `has_bismillah` | BOOLEAN | Yes | Defaults to true |
| `created_at` | TIMESTAMPTZ(6) | Yes | Import timestamp |
| `updated_at` | TIMESTAMPTZ(6) | Yes | Controlled reference update timestamp |

## Relationships and Indexes

- One surah has many ayahs and recitations.
- Primary key: `surah_number`.
- Index: `idx_quran_surahs_name_ar`.

## Integrity Rules

- Exactly 114 rows are expected after the canonical seed finishes.
- `verses_count` must match the imported ayah count.
- Updates require the controlled Quran reference import path.
