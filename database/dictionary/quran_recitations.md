# Quran Recitations

## Table

`quran_recitations`

## Description

Stores approved Quran audio recitations linked to reciters and Quran surahs.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| id | UUID | Yes | Primary key |
| public_id | VARCHAR(20) | Yes | Public identifier |
| reciter_id | UUID | Yes | References `quran_reciters.id` |
| surah_number | SMALLINT | Yes | References `quran_surahs.surah_number` |
| riwayah_code | VARCHAR(50) | Yes | Recitation narration code, such as `hafs_an_asim` |
| audio_url | TEXT | Yes | Audio file or streaming URL |
| duration_sec | INTEGER | No | Audio duration in seconds |
| audio_hash | CHAR(64) | No | SHA-256 integrity hash |
| bitrate_kbps | SMALLINT | No | Audio bitrate |
| file_size | BIGINT | No | File size in bytes |
| is_active | BOOLEAN | Yes | Whether the recitation is available |
| created_at | TIMESTAMPTZ | Yes | Creation timestamp |
| updated_at | TIMESTAMPTZ | Yes | Last update timestamp |

## Relationships

- Each recitation belongs to one reciter.
- Each recitation belongs to one Quran surah.
- One reciter may have multiple recitations.
- One surah may have recitations from multiple reciters.

## Constraints

- `public_id` must be unique.
- The combination of `reciter_id`, `surah_number`, and `riwayah_code` must be unique.
- A reciter or surah referenced by a recitation cannot be deleted while the recitation exists.

## Indexes

- `public_id`
- `surah_number`
- `riwayah_code`
- `is_active`
- Unique index on:
  - `reciter_id`
  - `surah_number`
  - `riwayah_code`

## Security Rules

- Audio records may only reference approved reciters.
- Audio hashes should be verified before publishing.
- Deactivated recitations must not appear in public API responses.
- Audio files are stored outside PostgreSQL; only metadata and URLs are stored in the database.

## Prisma Model

Defined in:

```text
database/prisma/quran-audio.prisma