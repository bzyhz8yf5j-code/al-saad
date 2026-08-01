# Translation Entries

## Table

`translation_entries`

## Description

Stores translated text for each Quran verse.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| translation_id | UUID | Yes | References translations.id |
| surah_number | SMALLINT | Yes | Surah number |
| ayah_number | SMALLINT | Yes | Ayah number |
| translated_text | TEXT | Yes | Verse translation |
| created_at | TIMESTAMPTZ | Yes | Creation timestamp |
| updated_at | TIMESTAMPTZ | Yes | Last update timestamp |

## Relationships

- Belongs to one translation.
- References one Quran ayah.

## Constraints

- One translation entry per translation, surah, and ayah.

## Indexes

- translation_id
- surah_number
- ayah_number

## Security Rules

- Translation text is read-only after approval.
- Only approved translations are exposed publicly.
- Every update must be recorded in the audit log.

## Prisma Model

Defined in:

database/prisma/quran-translations.prisma