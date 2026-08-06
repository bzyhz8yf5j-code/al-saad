# DB-1.0 Backup and Restore Runbook

## Purpose

This runbook defines the minimum verified procedure for backing up and restoring the Al-Saad DB-1.0 PostgreSQL database.

## Supported Baseline

- PostgreSQL 16
- Prisma migration: `database/prisma/migrations/0_db_1_0_baseline/migration.sql`
- Backup format: PostgreSQL custom archive
- Seed scope: core roles, permissions, and PLATFORM_ADMIN role-permission links

## Automated Verification

GitHub Actions runs:

```bash
bash database/scripts/verify_db1_seed_recovery.sh
```

The verification performs the following gates:

1. Applies committed Prisma migrations to a clean database.
2. Runs the seed twice.
3. Confirms seeded RBAC counts do not change after the second run.
4. Executes `database/sql/seed_idempotency_checks.sql`.
5. Creates a custom-format backup with `pg_dump`.
6. Creates a separate clean restore database.
7. Restores the backup with `pg_restore` in one transaction.
8. Verifies required DB-1.0 tables, migration history, Quran mutation guards, and seed records.
9. Compares row counts for every public table between source and restored databases.
10. Produces a SHA-256 checksum for the backup artifact.

## Manual Backup

Set a secure database URL without committing it:

```bash
export DATABASE_URL='postgresql://USER:PASSWORD@HOST:5432/al_saad'
mkdir -p backups
pg_dump \
  --format=custom \
  --compress=6 \
  --no-owner \
  --no-privileges \
  --file="backups/al_saad_$(date -u +%Y%m%dT%H%M%SZ).dump" \
  "$DATABASE_URL"
```

Create and store a checksum separately:

```bash
sha256sum backups/al_saad_*.dump
```

## Manual Restore Test

Restore only into a new or disposable database during verification:

```bash
export RESTORE_DATABASE_URL='postgresql://USER:PASSWORD@HOST:5432/al_saad_restore'
pg_restore \
  --exit-on-error \
  --single-transaction \
  --no-owner \
  --no-privileges \
  --dbname="$RESTORE_DATABASE_URL" \
  backups/al_saad_TIMESTAMP.dump
```

Then run:

```bash
psql "$RESTORE_DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -f database/sql/db1_restore_integrity_checks.sql

psql "$RESTORE_DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -f database/sql/seed_idempotency_checks.sql
```

## Production Safety Rules

- Never overwrite a production database during a restore test.
- Encrypt backups at rest and in transit.
- Restrict backup access to authorized operators.
- Do not place passwords, connection strings, or backup archives in Git.
- Record the database version, migration head, backup timestamp, checksum, operator, and restore-test result.
- Test restoration regularly; a backup is not accepted until it has been restored successfully.
- Load Quran reference data only from the approved versioned dataset, then run the Quran integrity checks separately.

## Recovery Decision

Before a production recovery:

1. Confirm the incident scope and recovery point.
2. Preserve the damaged database for investigation when possible.
3. Verify the selected archive checksum.
4. Restore into an isolated database first.
5. Run integrity and application smoke tests.
6. Obtain explicit operational approval before switching application traffic.

## DB-1.0 Acceptance

The backup and restore gate is complete only when the GitHub Actions workflow is green and the generated backup artifact and reports are available for review.
