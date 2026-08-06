#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

TMP_SCHEMA=".tmp/db1-prisma"
BASELINE_DIR="database/prisma/migrations/0_db_1_0_baseline"
BASELINE_SQL="$BASELINE_DIR/migration.sql"

python3 database/scripts/prepare_db1_schema.py \
  --manifest database/baseline/db1-manifest.json \
  --output "$TMP_SCHEMA"

npx prisma validate --schema "$TMP_SCHEMA"

mkdir -p "$BASELINE_DIR"
npx prisma migrate diff \
  --from-empty \
  --to-schema="$TMP_SCHEMA" \
  --script \
  --output "$BASELINE_SQL"

cat >> "$BASELINE_SQL" <<'SQL'

-- ============================================================
-- Al-Saad DB-1.0 custom PostgreSQL controls
-- ============================================================
SQL
cat database/sql/quran_reference_immutability.sql >> "$BASELINE_SQL"

printf 'provider = "postgresql"\n' > database/prisma/migrations/migration_lock.toml

if ! grep -q 'CREATE TABLE' "$BASELINE_SQL"; then
  echo "Baseline generation failed: no CREATE TABLE statement was produced" >&2
  exit 1
fi

if grep -q 'quran_khatmah' "$BASELINE_SQL"; then
  echo "Baseline generation failed: DB-2.0 khatmah tables were included" >&2
  exit 1
fi

if ! grep -q 'protect_quran_ayahs_from_update_delete' "$BASELINE_SQL"; then
  echo "Baseline generation failed: Quran immutability trigger is missing" >&2
  exit 1
fi

echo "Generated $BASELINE_SQL"
