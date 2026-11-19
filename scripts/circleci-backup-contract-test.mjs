import { readFile } from 'node:fs/promises';
const [script, config] = await Promise.all([
  readFile('deploy/circleci-encrypted-production-backup.sh', 'utf8'),
  readFile('.circleci/config.yml', 'utf8'),
]);
for (const required of ['CIRCLECI', 'CIRCLE_BRANCH', 'circleci-project-setup', 'pg_dump', 'pg_restore', 'PGSSLMODE=require', 'GnuPG_AES256_symmetric', 'public.dump', 'al_saad_restore', 'public_schema_only', 'AL_SAAD_BACKUP_STAGE=preflight', 'AL_SAAD_BACKUP_STAGE=isolated-db-readiness', 'AL_SAAD_BACKUP_STAGE=completed', 'invalid_template']) {
  if (!script.includes(required)) throw Error('CircleCI production backup contract missing ' + required);
}
for (const required of ['run_backup_checks:', 'default: false', 'al-saad-manual-encrypted-backup:', 'context: al-saad-backup', 'production-backup-ciphertext']) {
  if (!config.includes(required)) throw Error('CircleCI manual backup config missing ' + required);
}
if (!config.includes('Ensure local backup prerequisites (no Production connection)')) throw Error('Backup prerequisite step missing.');
if (/echo\s+.*AL_SAAD_BACKUP_DB_URL/.test(script)) throw Error('Do not expose database URL');
if (!script.includes('ARCHIVE_SHA256="$(sha256sum')) throw Error('Evidence hash must use the installed portable sha256sum client.');
if (script.includes('hashlib.file_digest')) throw Error('Evidence hash must not require Python 3.11 hashlib.file_digest.');
console.log('CircleCI encrypted backup source gate passed without accessing production.');
