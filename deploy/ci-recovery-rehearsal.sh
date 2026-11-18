#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# This is a disposable CircleCI database rehearsal, never a Production drill.
SOURCE='postgresql://postgres:circleci_local_only@127.0.0.1:5432/al_saad_ci'
TARGET='postgresql://postgres:circleci_local_only@127.0.0.1:5432/al_saad_ci_restore'
[[ "${CI:-}" == 'true' && "${CIRCLECI:-}" == 'true' ]] || { echo 'CircleCI-only recovery rehearsal'; exit 1; }
[[ "${DATABASE_URL:-}" == "$SOURCE" && "${DELIVERY_TEST_MODE:-}" == 'true' ]] || { echo 'Recovery rehearsal requires the exact isolated database and delivery test mode'; exit 1; }
[[ -z "${AL_SAAD_PRODUCTION_DATABASE_URL:-}" && -z "${AL_SAAD_RESTORE_DATABASE_URL:-}" ]] || { echo 'Production recovery variables are forbidden in this rehearsal'; exit 1; }

for tool in psql pg_dump pg_restore createdb dropdb; do command -v "$tool" >/dev/null; done
ROOT="$(mktemp -d)"
CREATED=false
cleanup() {
  if [[ "$CREATED" == true ]]; then
    dropdb --maintenance-db="$SOURCE" al_saad_ci_restore || true
  fi
  rm -rf "$ROOT"
}
trap cleanup EXIT

# Abort rather than overwrite a database that already exists.
createdb --maintenance-db="$SOURCE" al_saad_ci_restore
CREATED=true
mkdir -p .tmp/ci-recovery
psql "$SOURCE" -X -q -v ON_ERROR_STOP=1 -A -t -f deploy/collect-production-baseline.sql > "$ROOT/source.json"
pg_dump "$SOURCE" --format=custom --no-owner --no-privileges --file="$ROOT/fixture.dump"
pg_restore --dbname="$TARGET" --clean --if-exists --no-owner --no-privileges --exit-on-error --single-transaction "$ROOT/fixture.dump" > "$ROOT/restore.log" 2>&1
psql "$TARGET" -X -q -v ON_ERROR_STOP=1 -f deploy/verify-restored-database.sql > "$ROOT/verify.log" 2>&1
psql "$TARGET" -X -q -v ON_ERROR_STOP=1 -A -t -f deploy/collect-production-baseline.sql > "$ROOT/restored.json"
node deploy/compare-recovery-snapshots.mjs "$ROOT/source.json" "$ROOT/restored.json" > "$ROOT/comparison.json"
node --input-type=module - "$ROOT/comparison.json" <<'NODE'
import { readFile, writeFile } from 'node:fs/promises';
const result = JSON.parse(await readFile(process.argv[2], 'utf8'));
if (result.status !== 'match') throw new Error('Recovery rehearsal parity failed');
await writeFile('.tmp/ci-recovery/report.json', JSON.stringify({
  scope: 'DISPOSABLE_CI_ONLY',
  productionRestoreVerified: false,
  commit: process.env.CIRCLE_SHA1 ?? 'unknown',
  result: 'PASS',
  ...result,
}, null, 2) + '\n');
NODE
echo 'Disposable CI recovery rehearsal passed. Production recovery remains PENDING.'
