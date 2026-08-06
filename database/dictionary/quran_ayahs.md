# Data Dictionary — `quran_ayahs`

## Metadata

| Item | Value |
|---|---|
| Database version | DB-1.0 |
| Prisma model | `QuranAyah` |
| Source | `database/prisma/schema.prisma` |
| Status | Reviewed for DB-1.0 |

## Description

يحفظ النص القرآني المرجعي وموقع كل آية في السورة والجزء والحزب والصفحة. هذا الجدول مرجعي غير قابل للتعديل من واجهات المستخدم أو مركز الإدارة.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `surah_number` | SMALLINT | Yes | Part of composite primary key |
| `ayah_number` | SMALLINT | Yes | Part of composite primary key |
| `global_number` | INTEGER | Yes | Unique sequential ayah number |
| `uthmani_text` | TEXT | Yes | Canonical Uthmani text |
| `simple_text` | TEXT | No | Optional search/display text |
| `text_hash` | CHAR(64) | Yes | Integrity hash of canonical text |
| `juz_number` | SMALLINT | Yes | Reference to `quran_juz` |
| `hizb_number` | SMALLINT | Yes | Reference to `quran_hizb` |
| `page_number` | SMALLINT | Yes | Reference to `quran_pages` |
| `sajdah_type` | VARCHAR(20) | No | Controlled sajdah classification |
| `created_at` | TIMESTAMPTZ(6) | Yes | Import timestamp |

## Constraints and Indexes

- Composite primary key: (`surah_number`, `ayah_number`).
- `global_number` is unique.
- Foreign keys use `RESTRICT` deletion behavior.
- Indexes: `idx_quran_ayahs_juz`, `idx_quran_ayahs_hizb`, `idx_quran_ayahs_page`.

## Integrity Rules

- Expected canonical total: 6,236 numbered ayahs, subject to the approved numbering dataset.
- `text_hash` must be regenerated from the exact approved Uthmani text and verified after import.
- UPDATE and DELETE are blocked unless the controlled Quran import flag is enabled.
- Application and admin APIs must expose this table as read-only.
