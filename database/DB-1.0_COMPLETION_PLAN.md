# DB-1.0 Completion Plan

## Objective

Move the Al-Saad database milestone from **In Progress** to an implementation-ready and auditable DB-1.0 baseline.

## Current Inventory

- Prisma models: **40**
- Prisma enums: **25**
- Baseline migration committed at `database/prisma/migrations/0_db_1_0_baseline/migration.sql`.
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
   - Quran reference data and integrity hashes only after an approved dataset is supplied.

5. **Operations**
   - Backup and restore runbook.
   - Migration rollback policy.
   - Database health and integrity checks.

## Acceptance Criteria

- [ ] All mapped DB-1.0 tables have canonical dictionary files.
- [x] Prisma validation and backend build remain green.
- [x] Baseline migration SQL is generated, smoke-tested, and committed.
- [ ] Seed process is repeatable and idempotent.
- [ ] Quran row counts and text hashes are verified after the approved dataset is loaded.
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
- [x] Quran reference immutability SQL prepared, tested, and included in the baseline.
- [x] Advanced khatmah and daily-wird tables kept outside this DB-1.0 delivery because they are marked DB-2.0.
- [x] DB-1.0 baseline generated and applied successfully to clean PostgreSQL 16.
- [x] Seed idempotency SQL and backup/restore verification automation prepared.
- [x] Backup and restore runbook documented.

## Active Delivery

Execute the seed and recovery workflow on `main`: run the seed twice, verify RBAC counts, create and checksum a backup, restore it into a clean database, verify structural integrity, and compare all public-table row counts.

## Next Delivery

After the workflow is green, record the operational-readiness result, close the remaining non-Quran DB-1.0 gates, and advance active development to Backend API implementation.
