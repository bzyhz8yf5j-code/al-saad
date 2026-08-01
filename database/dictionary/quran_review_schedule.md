# Quran Review Schedule

## Table

`quran_review_schedule`

## Description

Stores personalized Quran revision schedules for users.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| user_id | UUID | Yes | References users.id |
| surah_number | SMALLINT | Yes | Surah to review |
| from_ayah | SMALLINT | Yes | Start ayah |
| to_ayah | SMALLINT | Yes | End ayah |
| scheduled_date | DATE | Yes | Planned review date |
| priority | SMALLINT | Yes | Review priority |
| completed | BOOLEAN | Yes | Completion status |
| completed_at | TIMESTAMPTZ | No | Completion timestamp |
| created_at | TIMESTAMPTZ | Yes | Creation timestamp |

## Relationships

- Belongs to one user.
- References one Quran surah.

## Constraints

- Multiple review items per user are allowed.

## Indexes

- user_id
- scheduled_date
- completed
- priority

## Security Rules

- Users can access only their own review schedule.
- Teachers may review schedules of assigned students.
- Completed review records remain in history for analytics.

## Prisma Model

Defined in:

database/prisma/quran-memorization.prisma