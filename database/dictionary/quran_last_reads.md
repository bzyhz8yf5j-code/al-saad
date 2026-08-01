# Quran Last Reads

## Table

`quran_last_reads`

## Description

Stores the latest reading location for each user.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| user_id | UUID | Yes | References users.id |
| surah_number | SMALLINT | Yes | Last opened surah |
| ayah_number | SMALLINT | Yes | Last opened ayah |
| page_number | SMALLINT | Yes | Mushaf page |
| updated_at | TIMESTAMPTZ | Yes | Last update |

## Constraints

- One record per user.

## Indexes

- user_id (unique)

## Security

- Users may only access their own record.

## Prisma

database/prisma/quran-reading.prisma