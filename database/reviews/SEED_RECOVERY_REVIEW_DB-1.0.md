# Seed and Recovery Review — DB-1.0

## Scope

This review covers:

- Core RBAC seed behavior.
- Repeat execution of the seed.
- Committed migration deployment.
- PostgreSQL backup creation.
- Restore into a separate clean database.
- Structural and row-count verification after restore.

## Seed Review

The active seed uses Prisma `upsert` for permissions and the `PLATFORM_ADMIN` role. Role-permission links use a composite primary key and `createMany(..., skipDuplicates: true)`.

The automated gate executes the seed twice and verifies:

- Exactly one `PLATFORM_ADMIN` role exists.
- The six DB-1.0 core permission codes exist.
- The administrator role has all six expected permissions.
- Counts remain unchanged after the second seed execution.
- Duplicate role and permission codes do not exist.

## Recovery Review

The automated gate:

- Creates a PostgreSQL custom-format archive.
- Records a SHA-256 checksum.
- Restores into `al_saad_restore`, not the source database.
- Uses `pg_restore --single-transaction --exit-on-error`.
- Verifies migration history, required tables, Quran mutation guards, and DB-2.0 exclusion.
- Compares every public-table row count between source and restored databases.

## Security and Operations

- Credentials are provided only through environment variables.
- Backup archives are workflow artifacts and are not committed to Git.
- Production backups require encryption, access controls, retention rules, and an audit record.
- A restore test must never target the active production database.

## Quran Boundary

This gate does not seed Quran text. Quran reference content remains blocked until an approved versioned dataset and its expected hashes are supplied. Once loaded, `database/sql/quran_integrity_checks.sql` must pass before release.

## Acceptance Criteria

- [ ] Baseline migration deploys successfully.
- [ ] First seed succeeds.
- [ ] Second seed succeeds without changing seeded counts.
- [ ] Seed integrity SQL passes.
- [ ] Backup archive and checksum are produced.
- [ ] Restore succeeds in one transaction.
- [ ] Restore integrity SQL passes.
- [ ] Source and restore row counts match for every public table.
- [ ] GitHub Actions workflow is green.

## Result

Automation and documentation are prepared. DB-1.0 operational readiness becomes complete after the workflow passes on `main`.
