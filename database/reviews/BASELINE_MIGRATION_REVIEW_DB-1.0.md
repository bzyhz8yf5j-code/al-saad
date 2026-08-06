# DB-1.0 Baseline Migration Review

## Status

Automation installed. The generated SQL is committed only after schema validation, application to a clean PostgreSQL database, and smoke testing succeed.

## Baseline Source

The baseline is generated from a temporary schema prepared by:

- `database/baseline/db1-manifest.json`
- `database/scripts/prepare_db1_schema.py`
- `database/scripts/generate_db1_baseline.sh`

## Version Boundary

The following DB-2.0 items are explicitly excluded:

- `database/prisma/quran-khatmah.prisma`
- `QuranKhatmahStatus`
- `QuranWirdUnit`

The smoke test also fails if `quran_khatmah` or `quran_daily_wird` appears in the generated DB-1.0 database.

## Generated Files

GitHub Actions generates and, on a successful `main` run, commits:

- `database/prisma/migrations/0_db_1_0_baseline/migration.sql`
- `database/prisma/migrations/migration_lock.toml`

## Validation Gates

1. Prepare the DB-1.0-only multi-file Prisma schema.
2. Run `prisma validate` against the prepared schema.
3. Generate SQL with `prisma migrate diff --from-empty --to-schema --script`.
4. Append the reviewed Quran immutability SQL.
5. Apply the SQL to a clean PostgreSQL 16 service.
6. Run `database/sql/db1_baseline_smoke_test.sql`.
7. Upload the migration as a workflow artifact.
8. Commit generated migration files only after all previous steps pass.

## Seed and Integrity

- Prisma seed is configured through `prisma.config.ts` and executed explicitly.
- `database/sql/quran_integrity_checks.sql` is run after loading the approved Quran dataset.
- Quran hashes must follow one documented normalization and hashing algorithm before production import.

## Manual Review Checklist

- [ ] Confirm all DB-1.0 tables, enums, indexes, and foreign keys are present.
- [ ] Confirm no DB-2.0 table or enum is present.
- [ ] Review all cascade, restrict, and set-null delete behaviors.
- [ ] Confirm Quran reference triggers appear after Quran table creation.
- [ ] Confirm migration applies to an empty PostgreSQL 16 database.
- [ ] Confirm the GitHub Actions run is green.
- [ ] Review the generated SQL before any persistent environment deployment.

## Production Rule

Do not run this baseline against an existing production database without first comparing the existing database and resolving migration history deliberately.
