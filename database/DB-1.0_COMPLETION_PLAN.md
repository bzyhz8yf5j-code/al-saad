# DB-1.0 Completion Plan

## Objective

Move the Al-Saad database milestone from **In Progress** to an implementation-ready and auditable DB-1.0 baseline.

## Current Inventory

- Prisma models: **40**
- Prisma enums: **25**
- Existing dictionary files are being aligned to mapped table names.
- Legacy aliases retained temporarily: `profiles`, `devices`, `sessions`, `translations`, `translation_entries`, `quran_last_reads`.

## Workstreams

1. **Dictionary alignment**
   - One canonical dictionary file per mapped database table.
   - File names must match the Prisma `@@map` table name exactly.
   - Legacy aliases are reviewed before archival.

2. **Schema consistency**
   - Validate relations, delete behavior, enums, defaults, and nullability.
   - Review indexes against expected API queries.

3. **Baseline migration**
   - Generate the DB-1.0 baseline migration from the validated multi-file Prisma schema.
   - Review generated SQL before applying it to any persistent database.
   - Include the reviewed Quran reference immutability trigger after table creation.

4. **Seed data**
   - Roles and permissions.
   - Core platform settings.
   - Quran reference data and integrity hashes.

5. **Operations**
   - Backup and restore runbook.
   - Migration rollback policy.
   - Database health and integrity checks.

## Acceptance Criteria

- [ ] All mapped DB-1.0 tables have canonical dictionary files.
- [ ] Prisma validation and backend build remain green.
- [ ] Baseline migration SQL is reviewed and committed.
- [ ] Seed process is repeatable and idempotent.
- [ ] Quran row counts and text hashes are verified.
- [ ] Constraints and indexes have an explicit review record.
- [ ] Backup and restore procedure is tested.
- [ ] `PROJECT_STATUS.md` is advanced to Backend API implementation.

## Completed Deliveries

- [x] Canonical identity dictionaries for `user_profiles`, `user_devices`, and `user_sessions`.
- [x] Canonical security dictionaries for `security_tokens`, `two_factor_authentication`, and `login_attempts`.
- [x] Prisma user relationships aligned with security models.
- [x] Security delete behavior and index review documented.
- [x] Quran reference dictionaries aligned for `quran_surahs`, `quran_ayahs`, `quran_juz`, `quran_hizb`, and `quran_pages`.
- [x] Quran engagement dictionaries aligned for `quran_bookmarks` and `quran_reading_progress`.
- [x] Explicit user relations added to Quran engagement models.
- [x] Quran reference immutability SQL prepared and reviewed.
- [x] Advanced khatmah and daily-wird tables kept outside this DB-1.0 delivery because they are marked DB-2.0.

## Next Delivery

Generate and review the DB-1.0 baseline migration, add repeatable integrity checks for the Quran seed, and document backup and restore verification.
