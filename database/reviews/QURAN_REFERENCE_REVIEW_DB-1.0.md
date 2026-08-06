# Quran Reference Review — DB-1.0

## Scope

Reviewed tables:

- `quran_surahs`
- `quran_ayahs`
- `quran_juz`
- `quran_hizb`
- `quran_pages`
- `quran_bookmarks`
- `quran_reading_progress`

Excluded from this DB-1.0 delivery:

- `quran_khatmah`
- `quran_khatmah_progress`
- `quran_daily_wird`

These remain in the advanced DB-2.0 scope until their versioning and product rules are approved.

## Schema Findings

1. Quran reference tables already use restrictive deletion behavior for ayah dependencies.
2. `QuranBookmark` and `QuranReadingProgress` had scalar `userId` fields without explicit Prisma relations.
3. The existing bookmark dictionary described fields that do not exist in the active Prisma model.
4. The reading-progress dictionary included `juz_number` and `created_at`, which are not present in the active model.
5. Active bookmark duplicate lookup needed an index compatible with soft deletion.
6. Canonical Quran text required an explicit database-level mutation control for the baseline migration.

## Changes Applied

- Added explicit user relations for bookmarks and reading progress.
- Added `idx_quran_bookmarks_user_ayah_active`.
- Aligned canonical dictionary files with the mapped table names and current Prisma fields.
- Added integrity expectations for 114 surahs, 30 juz, 60 hizb, the approved Mushaf page dataset, and the canonical ayah dataset.
- Added a PostgreSQL trigger script that blocks uncontrolled UPDATE and DELETE operations on `quran_ayahs` and `quran_surahs`.

## Import and Integrity Policy

- Quran reference data is loaded only from an approved, versioned dataset.
- Every ayah stores a `text_hash` derived from the exact approved Uthmani text.
- The seed/import process must verify row counts, coordinate uniqueness, surah verse counts, and hashes before completion.
- Ordinary application and administration connections are read-only for canonical Quran reference content.
- Any correction requires a reviewed migration or controlled importer transaction with an audit record.

## Baseline Migration Requirements

- Include `database/sql/quran_reference_immutability.sql` after creating the Quran reference tables.
- Confirm trigger creation in the migration review.
- Test that normal UPDATE and DELETE statements fail.
- Test that the controlled transaction-local import flag permits a reviewed correction.
- Verify Prisma validation and backend build remain green.

## Result

Quran reference and core engagement structures are aligned for DB-1.0 baseline migration preparation.
