# Quran Bookmarks

## Table

`quran_bookmarks`

## Description

Stores bookmarks created by users while reading the Quran.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| user_id | UUID | Yes | References users.id |
| surah_number | SMALLINT | Yes | Surah number |
| ayah_number | SMALLINT | Yes | Ayah number |
| page_number | SMALLINT | Yes | Mushaf page |
| note | TEXT | No | Optional user note |
| created_at | TIMESTAMPTZ | Yes | Creation timestamp |
| updated_at | TIMESTAMPTZ | Yes | Last update timestamp |

## Relationships

- Belongs to one user.
- References one Quran ayah.

## Constraints

- A user may create multiple bookmarks.
- Duplicate bookmarks for the same ayah are not allowed.

## Indexes

- user_id
- surah_number
- page_number

## Security Rules

- Users can access only their own bookmarks.
- Bookmarks synchronize across devices.
- Notes are private to the owner.

## Prisma Model

Defined in:

database/prisma/quran-reading.prisma