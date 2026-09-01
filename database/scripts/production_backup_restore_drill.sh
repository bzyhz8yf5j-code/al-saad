#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

: "${PRODUCTION_DATABASE_URL:?PRODUCTION_DATABASE_URL is required}"
: "${RESTORE_DATABASE_URL:?RESTORE_DATABASE_URL is required}"
: "${BACKUP_ENCRYPTION_PASSPHRASE:?BACKUP_ENCRYPTION_PASSPHRASE is required}"

WORK_DIR="${WORK_DIR:-.tmp/production-backup-restore}"
REPORT_DIR="$WORK_DIR/report"
RAW_DUMP="$WORK_DIR/al-saad-production-public.dump"
ENCRYPTED_DUMP="$WORK_DIR/al-saad-production-public.dump.enc"

mkdir -p "$REPORT_DIR"
chmod 700 "$WORK_DIR" "$REPORT_DIR"

cleanup() {
  rm -f "$RAW_DUMP"
}
trap cleanup EXIT

pg17() {
  docker run --rm --network host \
    -e PRODUCTION_DATABASE_URL \
    -e RESTORE_DATABASE_URL \
    -v "$ROOT_DIR:/workspace" \
    -w /workspace \
    postgres:17 "$@"
}

snapshot_query="$(cat <<'SQL'
SELECT
  (SELECT count(*) FROM public._prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL) AS completed_migrations,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS public_tables,
  (SELECT count(*) FROM public.quran_surahs) AS quran_surahs,
  (SELECT count(*) FROM public.quran_ayahs) AS quran_ayahs;
SQL
)"

printf 'Checking Production connectivity and fixed reference counts...\n'
pg17 psql "$PRODUCTION_DATABASE_URL" -X -v ON_ERROR_STOP=1 -A -t -F '|' \
  -c "$snapshot_query" > "$REPORT_DIR/production-reference.txt"

IFS='|' read -r migrations tables surahs ayahs < "$REPORT_DIR/production-reference.txt"
if [[ "$surahs" != "114" || "$ayahs" != "6236" ]]; then
  echo "Production Quran reference integrity failed before backup: surahs=$surahs ayahs=$ayahs" >&2
  exit 1
fi

printf 'Creating a consistent logical dump of the Production public schema...\n'
pg17 pg_dump "$PRODUCTION_DATABASE_URL" \
  --format=custom \
  --compress=6 \
  --no-owner \
  --no-privileges \
  --schema=public \
  --file="/workspace/$RAW_DUMP"

printf 'Resetting only the isolated restore schema...\n'
pg17 psql "$RESTORE_DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -c 'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;'

printf 'Restoring the dump into the isolated drill database...\n'
pg17 pg_restore \
  --exit-on-error \
  --single-transaction \
  --no-owner \
  --no-privileges \
  --dbname="$RESTORE_DATABASE_URL" \
  "/workspace/$RAW_DUMP"

printf 'Running the existing read-only restore verification contract...\n'
pg17 psql "$RESTORE_DATABASE_URL" -X -v ON_ERROR_STOP=1 \
  -f /workspace/deploy/verify-restored-database.sql \
  > "$REPORT_DIR/restored-database-check.txt"

pg17 psql "$RESTORE_DATABASE_URL" -X -v ON_ERROR_STOP=1 -A -t -F '|' \
  -c "$snapshot_query" > "$REPORT_DIR/restored-reference.txt"

if ! diff -u "$REPORT_DIR/production-reference.txt" "$REPORT_DIR/restored-reference.txt"; then
  echo 'Production backup/restore drill failed: fixed reference snapshot differs after restore.' >&2
  exit 1
fi

printf 'Encrypting the backup before any artifact upload...\n'
openssl enc -aes-256-cbc -salt -pbkdf2 -iter 250000 -md sha256 \
  -pass env:BACKUP_ENCRYPTION_PASSPHRASE \
  -in "$RAW_DUMP" \
  -out "$ENCRYPTED_DUMP"

raw_size="$(wc -c < "$RAW_DUMP" | tr -d ' ')"
encrypted_size="$(wc -c < "$ENCRYPTED_DUMP" | tr -d ' ')"
sha256sum "$ENCRYPTED_DUMP" > "$REPORT_DIR/encrypted-backup.sha256"

cat > "$REPORT_DIR/summary.txt" <<EOF
Al-Saad Production backup/restore drill: PASSED
Checked at UTC: $(date -u +'%Y-%m-%dT%H:%M:%SZ')
Completed migrations: $migrations
Public tables: $tables
Quran surahs: $surahs
Quran ayahs: $ayahs
Raw dump bytes before local cleanup: $raw_size
Encrypted artifact bytes: $encrypted_size
Encryption: AES-256-CBC + PBKDF2-SHA256, 250000 iterations
Restore target: isolated GitHub Actions PostgreSQL service
Production mutations: NONE
EOF

printf 'Production backup/restore drill passed; raw dump will now be removed locally.\n'
