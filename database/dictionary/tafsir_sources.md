# Tafsir Sources

## Table

`tafsir_sources`

## Description

Stores approved Tafsir references used throughout the Al-Saad platform.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| code | VARCHAR(50) | Yes | Unique source code |
| name_ar | VARCHAR(150) | Yes | Arabic name |
| name_en | VARCHAR(150) | No | English name |
| author | VARCHAR(150) | No | Author name |
| language | VARCHAR(20) | Yes | Language code |
| license | VARCHAR(100) | No | Usage license |
| website | TEXT | No | Official website |
| is_active | BOOLEAN | Yes | Active status |
| created_at | TIMESTAMPTZ | Yes | Creation timestamp |
| updated_at | TIMESTAMPTZ | Yes | Last update timestamp |

## Constraints

- `code` must be unique.

## Indexes

- code
- language
- is_active

## Security Rules

- Only approved Tafsir sources may be published.
- Disabled sources are hidden from public APIs.

## Prisma Model

Defined in:

database/prisma/quran-tafsir.prisma