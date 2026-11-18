#!/usr/bin/env bash
set -euo pipefail
set +x
umask 077
cd "$(dirname "${BASH_SOURCE[0]}")/.."
if [[ "${CIRCLECI:-}" != true ||
      "${CIRCLE_BRANCH:-}" != circleci-project-setup ]]; then
  echo 'CircleCI manual backup must run on the approved candidate branch only.' >&2
  exit 1
fi
PASSPHRASE="${AL_SAAD_BACKUP_PASSPHRASE:-}"
if [[ -z "${AL_SAAD_BACKUP_DB_URL:-}" || ${#PASSPHRASE} -lt 24 ||
      "$PASSPHRASE" == *$'\n'* ]]; then
  echo 'Missing production URL or secure 24+-character encryption passphrase in restricted context.' >&2
  exit 1
fi
for cmd in psql pg_dump pg_restore python3 gpg sha256sum; do
  command -v "$cmd" >/dev/null || { echo "Missing prerequisite: $cmd" >&2; exit 1; }
done
[[ "$(pg_dump --version)" == *' 17.'* ]] || { echo 'PostgreSQL 17 client required.' >&2; exit 1; }
python3 - <<'PY'
import os, sys
from urllib.parse import urlsplit, unquote, parse_qs
ref = 'yaphnkknbbilppiwvfju'
try:
    u = urlsplit(os.environ['AL_SAAD_BACKUP_DB_URL'])
    host = (u.hostname or '').lower()
    user = unquote(u.username or '')
    sslmode = parse_qs(u.query).get('sslmode', [None])[0]
    allowed = (host == 'db.' + ref + '.supabase.co' and user == 'postgres') or (
        host.endswith('.pooler.supabase.com') and user == 'postgres.' + ref)
    valid = u.scheme in ('postgres','postgresql') and allowed and u.path == '/postgres' and \
        (u.port is None or u.port == 5432) and u.password and \
        (sslmode is None or sslmode.lower() in ('require','verify-ca','verify-full'))
    if not valid: raise ValueError()
except Exception:
    sys.exit('Backup database scope rejected: must be Al-Saad direct/SESSION pooler, TLS, port 5432.')
print('Read-only Al-Saad production database URL validated without logging credentials.')
PY
ROOT="$(mktemp -d)"
trap 'rm -rf "$ROOT"' EXIT
OUT=".tmp/circleci-production-backup"
mkdir -p "$OUT"
chmod 700 "$OUT"
ARCHIVE="$OUT/al-saad-public-$(date -u +%Y%m%dT%H%M%SZ).dump.gpg"
TARGET='postgresql://postgres:ci_only@127.0.0.1:5432/al_saad_restore'
# Every production connection is a SELECT or pg_dump; never update or restore production.
PGSSLMODE=require psql "$AL_SAAD_BACKUP_DB_URL" -X -q -v ON_ERROR_STOP=1 -A -t \
  -f deploy/collect-production-baseline.sql > "$ROOT/source.json"
PGSSLMODE=require pg_dump "$AL_SAAD_BACKUP_DB_URL" --schema=public \
  --format=custom --no-owner --no-privileges --file="$ROOT/public.dump"
PGSSLMODE=prefer pg_restore --dbname="$TARGET" --clean --if-exists --no-owner \
  --no-privileges --exit-on-error "$ROOT/public.dump" > "$ROOT/restore.log" 2>&1
PGSSLMODE=prefer psql "$TARGET" -X -q -v ON_ERROR_STOP=1 \
  -f deploy/verify-restored-database.sql > "$ROOT/verify.log" 2>&1
PGSSLMODE=prefer psql "$TARGET" -X -q -v ON_ERROR_STOP=1 -A -t \
  -f deploy/collect-production-baseline.sql > "$ROOT/restored.json"
python3 - "$ROOT/source.json" "$ROOT/restored.json" <<'PY'
import json, sys
a,b=[json.load(open(p)) for p in sys.argv[1:]]
for key in set(a).union(b) - {'snapshot_utc'}:
    if not isinstance(a.get(key),int) or not isinstance(b.get(key),int) or a[key] != b[key]:
        sys.exit('Isolated restore aggregate parity mismatch; no artifact uploaded.')
if a.get('quran_surahs') != 114 or a.get('quran_ayahs') != 6236:
    sys.exit('Quran baseline mismatch.')
print('Production public-schema dump restored to isolated PG17; aggregate parity verified.')
PY
gpg --batch --yes --pinentry-mode loopback --passphrase-fd 3 \
  --symmetric --cipher-algo AES256 --s2k-mode 3 --s2k-digest-algo SHA512 \
  --s2k-count 65011712 --compress-algo none --output "$ARCHIVE" "$ROOT/public.dump" \
  3<<<"$PASSPHRASE"
EXPECTED="$(sha256sum "$ROOT/public.dump" | cut -d' ' -f1)"
ACTUAL="$(gpg --batch --pinentry-mode loopback --passphrase-fd 3 \
  --decrypt "$ARCHIVE" 3<<<"$PASSPHRASE" | sha256sum | cut -d' ' -f1)"
[[ "$EXPECTED" == "$ACTUAL" ]] || { echo 'Encrypted archive integrity failed.' >&2; exit 1; }
ARCHIVE="$ARCHIVE" OUT="$OUT" python3 - <<'PY'
import os, json, hashlib
archive=os.environ['ARCHIVE']
with open(archive,'rb') as fp: digest=hashlib.file_digest(fp,'sha256').hexdigest()
report={'scope':'public_schema_only','source':'al-saad-production',
'restored_to':'disposable_postgresql17_ci_only','production_writes':False,
'encryption':'GnuPG_AES256_symmetric','encrypted_file_sha256':digest,
'aggregate_parity':'match','media_and_storage_backup_verified':False,
'full_disaster_recovery_verified':False,'release_status':'PENDING'}
with open(os.environ['OUT']+'/evidence.json','w') as fp: json.dump(report,fp,indent=2)
PY
rm -f "$ROOT/public.dump" "$ROOT/source.json" "$ROOT/restored.json" \
  "$ROOT/restore.log" "$ROOT/verify.log"
[[ -s "$ARCHIVE" && -s "$OUT/evidence.json" ]] || exit 1
echo 'Encrypted public-schema backup READY for download. External media still PENDING.'
