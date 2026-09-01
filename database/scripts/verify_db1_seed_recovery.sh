#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

: "${DATABASE_URL:?DATABASE_URL is required}"

PGHOST="${PGHOST:-localhost}"
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-postgres}"
RESTORE_DB_NAME="${RESTORE_DB_NAME:-al_saad_restore}"
RESTORE_DATABASE_URL="${RESTORE_DATABASE_URL:-postgresql://${PGUSER}@${PGHOST}:${PGPORT}/${RESTORE_DB_NAME}}"
BACKUP_FILE="${BACKUP_FILE:-.tmp/al_saad_db1.dump}"
REPORT_DIR="${REPORT_DIR:-.tmp/db1-seed-recovery}"

mkdir -p "$(dirname "$BACKUP_FILE")" "$REPORT_DIR"

psql_file() {
  local database_url="$1"
  local file_path="$2"
  psql "$database_url" -X -v ON_ERROR_STOP=1 -f "$file_path"
}

seed_snapshot() {
  local database_url="$1"
  psql "$database_url" -X -A -t -F '|' -v ON_ERROR_STOP=1 -c "
    SELECT
      (SELECT count(*) FROM roles WHERE code IN ('PLATFORM_ADMIN', 'MODERATION_REVIEWER')),
      (SELECT count(*) FROM permissions WHERE code IN (
        'rbac.read',
        'rbac.assign',
        'users.read',
        'users.manage',
        'admin.dashboard.read',
        'audit.read',
        'reports.read',
        'reports.manage',
        'reports.assign',
        'appeals.read',
        'appeals.manage',
        'moderation.risk.read'
      )),
      (SELECT count(*)
       FROM role_permissions rp
       JOIN roles r ON r.id = rp.role_id
       WHERE r.code = 'PLATFORM_ADMIN'),
      (SELECT count(*)
       FROM role_permissions rp
       JOIN roles r ON r.id = rp.role_id
       WHERE r.code = 'MODERATION_REVIEWER');
  "
}

write_table_counts() {
  local database_url="$1"
  local output_file="$2"
  local tables_file="${output_file}.tables"

  psql "$database_url" -X -A -t -v ON_ERROR_STOP=1 -c "
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename;
  " > "$tables_file"

  : > "$output_file"
  while IFS= read -r table_name; do
    [[ -z "$table_name" ]] && continue
    local escaped_table="${table_name//\"/\"\"}"
    local row_count
    row_count="$(psql "$database_url" -X -A -t -v ON_ERROR_STOP=1 \
      -c "SELECT count(*) FROM \"${escaped_table}\";")"
    printf '%s|%s\n' "$table_name" "$row_count" >> "$output_file"
  done < "$tables_file"

  rm -f "$tables_file"
}

printf 'Applying committed database migrations...\n'
npx prisma migrate deploy --config ./prisma.config.ts

printf 'Running first seed...\n'
npm --prefix backend run prisma:seed
first_seed_snapshot="$(seed_snapshot "$DATABASE_URL")"
printf '%s\n' "$first_seed_snapshot" > "$REPORT_DIR/seed-first.txt"

printf 'Running second seed to verify idempotency...\n'
npm --prefix backend run prisma:seed
second_seed_snapshot="$(seed_snapshot "$DATABASE_URL")"
printf '%s\n' "$second_seed_snapshot" > "$REPORT_DIR/seed-second.txt"

if [[ "$first_seed_snapshot" != "$second_seed_snapshot" ]]; then
  echo 'Seed idempotency failed: row counts changed after the second run.' >&2
  diff -u "$REPORT_DIR/seed-first.txt" "$REPORT_DIR/seed-second.txt" || true
  exit 1
fi

psql_file "$DATABASE_URL" database/sql/seed_idempotency_checks.sql
psql_file "$DATABASE_URL" database/sql/db11_profile_privacy_checks.sql
psql_file "$DATABASE_URL" database/sql/db1_2_profile_avatar_integrity_checks.sql
psql_file "$DATABASE_URL" database/sql/db1_3_member_blocking_integrity_checks.sql
psql_file "$DATABASE_URL" database/sql/db1_4_messaging_groups_integrity_checks.sql
psql_file "$DATABASE_URL" database/sql/db1_5_moderation_integrity_checks.sql
psql_file "$DATABASE_URL" database/sql/db1_6_moderation_appeals_integrity_checks.sql
psql_file "$DATABASE_URL" database/sql/db1_7_prayer_times_integrity_checks.sql
psql_file "$DATABASE_URL" database/sql/production_fk_covering_index_checks.sql
write_table_counts "$DATABASE_URL" "$REPORT_DIR/source-counts.txt"

printf 'Creating database backup...\n'
pg_dump \
  --format=custom \
  --compress=6 \
  --no-owner \
  --no-privileges \
  --file="$BACKUP_FILE" \
  "$DATABASE_URL"

sha256sum "$BACKUP_FILE" > "$REPORT_DIR/backup.sha256"

printf 'Recreating restore database %s...\n' "$RESTORE_DB_NAME"
dropdb \
  --if-exists \
  --force \
  --host="$PGHOST" \
  --port="$PGPORT" \
  --username="$PGUSER" \
  "$RESTORE_DB_NAME"

createdb \
  --template=template0 \
  --host="$PGHOST" \
  --port="$PGPORT" \
  --username="$PGUSER" \
  "$RESTORE_DB_NAME"

printf 'Restoring database backup...\n'
pg_restore \
  --exit-on-error \
  --single-transaction \
  --no-owner \
  --no-privileges \
  --dbname="$RESTORE_DATABASE_URL" \
  "$BACKUP_FILE"

psql_file "$RESTORE_DATABASE_URL" database/sql/db1_restore_integrity_checks.sql
psql_file "$RESTORE_DATABASE_URL" database/sql/db11_profile_privacy_checks.sql
psql_file "$RESTORE_DATABASE_URL" database/sql/db1_2_profile_avatar_integrity_checks.sql
psql_file "$RESTORE_DATABASE_URL" database/sql/db1_3_member_blocking_integrity_checks.sql
psql_file "$RESTORE_DATABASE_URL" database/sql/db1_4_messaging_groups_integrity_checks.sql
psql_file "$RESTORE_DATABASE_URL" database/sql/db1_5_moderation_integrity_checks.sql
psql_file "$RESTORE_DATABASE_URL" database/sql/db1_6_moderation_appeals_integrity_checks.sql
psql_file "$RESTORE_DATABASE_URL" database/sql/db1_7_prayer_times_integrity_checks.sql
psql_file "$RESTORE_DATABASE_URL" database/sql/seed_idempotency_checks.sql
psql_file "$RESTORE_DATABASE_URL" database/sql/production_fk_covering_index_checks.sql
write_table_counts "$RESTORE_DATABASE_URL" "$REPORT_DIR/restore-counts.txt"

if ! diff -u "$REPORT_DIR/source-counts.txt" "$REPORT_DIR/restore-counts.txt"; then
  echo 'Backup/restore verification failed: table row counts differ.' >&2
  exit 1
fi

printf 'Database seed idempotency and backup/restore verification passed.\n'
