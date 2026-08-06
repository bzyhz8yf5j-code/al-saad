# Database Dictionary

This directory is the canonical data dictionary for DB-1.0.

## Naming Rule

Each file name must match the physical PostgreSQL table name declared by Prisma `@@map`.

Example:

- Prisma model: `UserProfile`
- Database table: `user_profiles`
- Dictionary file: `user_profiles.md`

## Status Values

- **Draft for DB-1.0 completion** — generated from the current Prisma schema and awaiting domain review.
- **Approved** — reviewed against requirements and migration SQL.
- **Deprecated alias** — older documentation name retained temporarily for traceability.

## Legacy Aliases Pending Review

| Legacy file | Canonical table |
|---|---|
| `profiles.md` | `user_profiles.md` |
| `devices.md` | `user_devices.md` |
| `sessions.md` | `user_sessions.md` |
| `translations.md` | `quran_translations.md` |
| `translation_entries.md` | `quran_translation_entries.md` |
| `quran_last_reads.md` | No current mapped table; requires product decision |

Do not delete a legacy file until its content has been compared with the canonical Prisma model.
