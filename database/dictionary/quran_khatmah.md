# Quran Khatmah

## Table

`quran_khatmah`

## Description

Stores Quran completion (Khatmah) plans and progress for users.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| user_id | UUID | Yes | References users.id |
| title | VARCHAR(150) | Yes | Plan title |
| target_days | SMALLINT | Yes | Planned completion days |
| current_juz | SMALLINT | Yes | Current Juz |
| completed_juz | SMALLINT | Yes | Completed Juz count |
| is_completed | BOOLEAN | Yes | Completion status |
| started_at | TIMESTAMPTZ | Yes | Start date |
| completed_at | TIMESTAMPTZ | No | Completion date |
| created_at | TIMESTAMPTZ | Yes | Creation timestamp |
| updated_at | TIMESTAMPTZ | Yes | Last update |

## Relationships

- Belongs to one user.

## Constraints

- Multiple Khatmah plans are allowed.
- Only one active Khatmah plan per user.

## Indexes

- user_id
- is_completed
- started_at

## Security Rules

- Users can only access their own Khatmah plans.
- Completed plans become read-only.
- Progress is synchronized across all devices.

## Prisma Model

Defined in:

database/prisma/quran-khatmah.prisma