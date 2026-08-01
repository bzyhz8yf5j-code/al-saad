# Tafsir Entries

## Table

`tafsir_entries`

## Description

Stores Tafsir content for individual Quran verses.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| source_id | UUID | Yes | References tafsir_sources.id |
| surah_number | SMALLINT | Yes | Surah number |
| ayah_number | SMALLINT | Yes | Ayah number |
| content | TEXT | Yes | Tafsir text |
| language | VARCHAR(20) | Yes | Language code |
| created_at | TIMESTAMPTZ | Yes | Creation timestamp |
| updated_at | TIMESTAMPTZ | Yes | Last update timestamp |

## Relationships

- Belongs to one Tafsir source.
- References one Quran ayah.

## Constraints

- One Tafsir entry per source, surah, ayah, and language.

## Indexes

- source_id
- surah_number
- ayah_number
- language

## Security Rules

- Tafsir content is read-only after publication.
- Only approved sources are exposed through public APIs.
- All content changes must be logged.

## Prisma Model

Defined in:

database/prisma/quran-tafsir.prisma