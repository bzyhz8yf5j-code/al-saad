# Quran Memorization Plans

## Table

`quran_memorization_plans`

## Description

Stores long-term memorization plans for users.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| user_id | UUID | Yes | References users.id |
| title | VARCHAR(150) | Yes | Plan title |
| start_surah | SMALLINT | Yes | Starting surah |
| end_surah | SMALLINT | Yes | Ending surah |
| target_months | SMALLINT | Yes | Planned duration in months |
| completed_percent | DECIMAL(5,2) | Yes | Progress percentage |
| is_active | BOOLEAN | Yes | Active plan |
| created_at | TIMESTAMPTZ | Yes | Creation timestamp |
| updated_at | TIMESTAMPTZ | Yes | Last update timestamp |

## Relationships

- Belongs to one user.

## Constraints

- One active memorization plan per user.

## Indexes

- user_id
- is_active

## Security Rules

- Users can only access their own memorization plans.
- Teachers may access plans of assigned students.
- Historical plans remain read-only after completion.

## Prisma Model

Defined in:

database/prisma/quran-memorization.prisma