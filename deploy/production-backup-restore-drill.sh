#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

for command in node psql pg_dump pg_restore sha256sum; do
  command -v "$command" >/dev/null 2>&1 || { echo "Missing required command: $command" >&2; exit 1; }
done

: "${AL_SAAD_PRODUCTION_DATABASE_URL:?AL_SAAD_PRODUCTION_DATABASE_URL is required}"
: "${AL_SAAD_RESTORE_DATABASE_URL:?AL_SAAD_RESTORE_DATABASE_URL is required}"

node deploy/validate-recovery-target.mjs

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUTPUT_DIR="${AL_SAAD_DRILL_OUTPUT_DIR:-.tmp/production-recovery-drill/${STAMP}}"
mkdir -p "$OUTPUT_DIR"
chmod 700 "$OUTPUT_DIR"

SOURCE_JSON="$OUTPUT_DIR/production-baseline.json"
RESTORED_JSON="$OUTPUT_DIR/restored-baseline.json"
DUMP_FILE="$OUTPUT_DIR/al-saad-production-${STAMP}.dump"
CHECKSUM_FILE="$DUMP_FILE.sha256"
COMPARE_JSON="$OUTPUT_DIR/recovery-comparison.json"
VERIFY_LOG="$OUTPUT_DIR/restored-verification.log"
RESTORE_LOG="$OUTPUT_DIR/restore.log"
EVIDENCE_FILE="$OUTPUT_DIR/recovery-evidence.md"

# Aggregate-only snapshot; do not print connection strings.
psql "$AL_SAAD_PRODUCTION_DATABASE_URL" -X -q -v ON_ERROR_STOP=1 -A -t \
  -f deploy/collect-production-baseline.sql > "$SOURCE_JSON"

# Custom-format archive supports pg_restore verification while keeping ownership/ACLs out of the drill.
pg_dump "$AL_SAAD_PRODUCTION_DATABASE_URL" \
  --format=custom \
  --no-owner \
  --no-privileges \
  --file="$DUMP_FILE"
chmod 600 "$DUMP_FILE"
sha256sum "$DUMP_FILE" > "$CHECKSUM_FILE"

# Destructive operations are permitted only on the explicitly confirmed isolated target.
# The validator refuses the same source/target database identity before this point.
pg_restore \
  --dbname="$AL_SAAD_RESTORE_DATABASE_URL" \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  --exit-on-error \
  "$DUMP_FILE" >"$RESTORE_LOG" 2>&1

psql "$AL_SAAD_RESTORE_DATABASE_URL" -X -q -v ON_ERROR_STOP=1 \
  -f deploy/verify-restored-database.sql >"$VERIFY_LOG" 2>&1
psql "$AL_SAAD_RESTORE_DATABASE_URL" -X -q -v ON_ERROR_STOP=1 -A -t \
  -f deploy/collect-production-baseline.sql > "$RESTORED_JSON"

node deploy/compare-recovery-snapshots.mjs "$SOURCE_JSON" "$RESTORED_JSON" > "$COMPARE_JSON"
node deploy/render-recovery-evidence.mjs \
  "$SOURCE_JSON" "$RESTORED_JSON" "$COMPARE_JSON" "$DUMP_FILE" "$CHECKSUM_FILE" > "$EVIDENCE_FILE"

cat <<EOF
Al-Saad Production recovery drill completed locally with aggregate parity verified.
Evidence: $EVIDENCE_FILE
Backup archive remains local and ignored by Git. Do not upload the dump or database URLs to GitHub/Actions.
EOF
