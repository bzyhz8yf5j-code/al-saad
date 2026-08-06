# DB-1.0 Migrations

The Prisma migration directory is configured at `database/prisma/migrations`.

## Baseline Procedure

1. Confirm `DATABASE_URL` points to an isolated development database.
2. Run Prisma validation and formatting.
3. Generate the baseline migration from the approved multi-file schema.
4. Review SQL for destructive operations, indexes, foreign keys, and enum creation.
5. Apply to a clean PostgreSQL database.
6. Run seed data twice to confirm idempotency.
7. Run backend type-check and build.
8. Record the migration checksum and verification result.

## Safety Rules

- Never generate the baseline against production.
- Never edit an applied migration silently.
- Every schema change after DB-1.0 requires a new migration and documentation version.
- Backup and restore must be tested before production deployment.
