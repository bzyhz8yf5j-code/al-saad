# Quran Reading Progress

## Table

`quran_reading_progress`

## Description

Stores each user's Quran reading progress.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| user_id | UUID | Yes | References users.id |
| surah_number | SMALLINT | Yes | Current surah |
| ayah_number | SMALLINT | Yes | Current ayah |
| page_number | SMALLINT | Yes | Current page |
| juz_number | SMALLINT | Yes | Current juz |
| last_read_at | TIMESTAMPTZ | Yes | Last reading timestamp |
| created_at | TIMESTAMPTZ | Yes | Creation timestamp |
| updated_at | TIMESTAMPTZ | Yes | Last update timestamp |

## Relationships

- Belongs to one user.
- References one Quran surah.
- References one Quran ayah.

## Constraints

- One progress record per user.

## Indexes

- user_id (unique)
- surah_number
- page_number
- juz_number

## Security Rules

- Users can only update their own reading progress.
- Reading progress is synchronized across devices.
- Progress updates should be atomic.

## Prisma Model

Defined in:

database/prisma/quran-reading.prisma