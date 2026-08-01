# Quran Translations

## Table

`translations`

## Description

Stores approved Quran translation metadata.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| code | VARCHAR(50) | Yes | Unique translation code |
| language | VARCHAR(20) | Yes | ISO language code |
| language_name | VARCHAR(100) | Yes | Language name |
| translator | VARCHAR(150) | Yes | Translator name |
| version | VARCHAR(50) | No | Translation version |
| license | VARCHAR(100) | No | License |
| website | TEXT | No | Official source |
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

- Only approved translations are available publicly.
- Disabled translations are excluded from API responses.
- Translation metadata is managed only by administrators.

## Prisma Model

Defined in:

database/prisma/quran-translations.prisma