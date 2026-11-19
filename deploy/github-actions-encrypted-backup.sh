#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "${BASH_SOURCE[0]}")/.."

if [[ "${GITHUB_ACTIONS:-}" != 'true' ||
      "${GITHUB_EVENT_NAME:-}" != 'workflow_dispatch' ||
      "${GITHUB_REF:-}" != 'refs/heads/circleci-project-setup' ]]; then
  echo 'Backup can only run manually on the candidate branch.' >&2
  exit 1
fi
BACKUP_PASSPHRASE="${AL_SAAD_BACKUP_PASSPHRASE:-}"
if [[ -z "${AL_SAAD_BACKUP_DB_URL:-}" ||
      ${#BACKUP_PASSPHRASE} -lt 24 ||
      "$BACKUP_PASSPHRASE" == *$'\n'* ]]; then
  echo 'GitHub backup URL and 24+-character one-line encryption secret are required.' >&2
  exit 1
fi
node deploy/validate-github-backup-source.mjs
for tool in docker gpg sha256sum node; do
  command -v "$tool" >/dev/null 2>&1 || { echo "Missing backup utility: $tool" >&2; exit 1; }
done

# The plaintext is confined to this short-lived isolated GitHub runner.
ROOT="$(mktemp -d)"
trap 'rm -rf "$ROOT"' EXIT
OUTPUT="${RUNNER_TEMP:?}/al-saad-encrypted-backup"
mkdir -p "$OUTPUT"
chmod 700 "$OUTPUT"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
ARCHIVE="$OUTPUT/al-saad-public-$STAMP.dump.gpg"

# PostgreSQL 17 client matches the production server's verified major version.
docker run --rm --network host \
  -e AL_SAAD_BACKUP_DB_URL -e PGSSLMODE=require -e PGCONNECT_TIMEOUT=15 \
  -v "$ROOT:/work" -v "$PWD/deploy:/deploy:ro" postgres:17 \
  sh -ec 'psql "$AL_SAAD_BACKUP_DB_URL" -X -q -v ON_ERROR_STOP=1 -A -t -f /deploy/collect-production-baseline.sql > /work/source.json'

docker run --rm --network host \
  -e AL_SAAD_BACKUP_DB_URL -e PGSSLMODE=require -e PGCONNECT_TIMEOUT=15 \
  -v "$ROOT:/work" postgres:17 \
  sh -ec 'pg_dump --dbname="$AL_SAAD_BACKUP_DB_URL" --schema=public --format=custom --no-owner --no-privileges --file=/work/public.dump'

# Fixed disposable PostgreSQL 17 target: never use production for a restore.
docker run --rm --network host -v "$ROOT:/work" postgres:17 \
  sh -ec 'pg_restore --dbname="postgresql://postgres:ci_only@127.0.0.1:5432/al_saad_restore" --clean --if-exists --no-owner --no-privileges --exit-on-error /work/public.dump > /work/restore.log 2>&1'
docker run --rm --network host -v "$ROOT:/work" -v "$PWD/deploy:/deploy:ro" postgres:17 \
  sh -ec 'psql "postgresql://postgres:ci_only@127.0.0.1:5432/al_saad_restore" -X -q -v ON_ERROR_STOP=1 -f /deploy/verify-restored-database.sql > /work/verify.log 2>&1'
docker run --rm --network host -v "$ROOT:/work" -v "$PWD/deploy:/deploy:ro" postgres:17 \
  sh -ec 'psql "postgresql://postgres:ci_only@127.0.0.1:5432/al_saad_restore" -X -q -v ON_ERROR_STOP=1 -A -t -f /deploy/collect-production-baseline.sql > /work/restored.json'
node deploy/compare-recovery-snapshots.mjs "$ROOT/source.json" "$ROOT/restored.json" > "$ROOT/comparison.json"

# AES-256 GPG symmetric encryption, with protected passphrase on FD 3 only.
gpg --batch --yes --pinentry-mode loopback --passphrase-fd 3 \
  --symmetric --cipher-algo AES256 --s2k-mode 3 --s2k-digest-algo SHA512 \
  --s2k-count 65011712 --compress-algo none --output "$ARCHIVE" "$ROOT/public.dump" \
  3<<<"$BACKUP_PASSPHRASE"

EXPECTED_SHA="$(sha256sum "$ROOT/public.dump" | cut -d' ' -f1)"
DECRYPTED_SHA="$(gpg --batch --pinentry-mode loopback --passphrase-fd 3 \
  --decrypt "$ARCHIVE" 3<<<"$BACKUP_PASSPHRASE" | sha256sum | cut -d' ' -f1)"
[[ "$EXPECTED_SHA" == "$DECRYPTED_SHA" ]] || { echo 'Encrypted backup integrity check failed.' >&2; exit 1; }

OUTPUT="$OUTPUT" ARCHIVE="$ARCHIVE" STAMP="$STAMP" ROOT="$ROOT" node --input-type=module - <<'NODE'
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
const comparison = JSON.parse(await readFile(process.env.ROOT + '/comparison.json', 'utf8'));
if (comparison.status !== 'match') throw new Error('Isolated restore parity failed.');
const ciphertext = await readFile(process.env.ARCHIVE);
const evidence = {
  source: 'al-saad-production',
  backup_scope: 'public_schema_only; Supabase Auth/Storage objects and Render media excluded',
  restored_to: 'disposable_postgresql17_ci_only',
  production_written: false,
  backup_date_utc: process.env.STAMP,
  encrypted_file: basename(process.env.ARCHIVE),
  encrypted_sha256: createHash('sha256').update(ciphertext).digest('hex'),
  encryption: 'GnuPG AES256 symmetric, passphrase held in Actions Secret',
  aggregate_parity: comparison.status,
  compared_keys: comparison.compared_keys,
  artifact_retention_days: 7,
  external_media_backup_verified: false,
  official_release_status: 'PENDING'
};
await writeFile(process.env.OUTPUT + '/evidence.json', JSON.stringify(evidence, null, 2) + '\n', { mode: 0o600 });
NODE

# Delete unencrypted data before the upload-artifact step runs.
rm -f "$ROOT/public.dump" "$ROOT/source.json" "$ROOT/restored.json" "$ROOT/restore.log" "$ROOT/verify.log"
[[ -s "$ARCHIVE" && -s "$OUTPUT/evidence.json" ]] || { echo 'Backup artifact not ready.' >&2; exit 1; }
echo 'Encrypted public-schema archive and isolated recovery parity verified. Media remains PENDING.'
