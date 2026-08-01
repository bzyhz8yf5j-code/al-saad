# Quran Memorization Sessions

## Table

`quran_memorization_sessions`

## Description

Stores memorization and revision sessions for users.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| user_id | UUID | Yes | References users.id |
| session_type | VARCHAR(20) | Yes | memorization / revision |
| surah_number | SMALLINT | Yes | Surah |
| from_ayah | SMALLINT | Yes | Start ayah |
| to_ayah | SMALLINT | Yes | End ayah |
| grade | SMALLINT | No | Session evaluation (0–100) |
| duration_minutes | INTEGER | No | Session duration |
| teacher_notes | TEXT | No | Teacher notes |
| completed_at | TIMESTAMPTZ | Yes | Completion time |
| created_at | TIMESTAMPTZ | Yes | Creation time |

## Indexes

- user_id
- surah_number
- completed_at

## Security

- Users access only their own sessions.
- Teachers can access sessions they supervise.
- Session history is immutable after completion.

## Prisma

database/prisma/quran-memorization.prisma