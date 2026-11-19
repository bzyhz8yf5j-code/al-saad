import { readFile } from 'node:fs/promises';

async function text(path) {
  return readFile(path, 'utf8');
}
function requireAll(source, values, label) {
  for (const value of values) {
    if (!source.includes(value)) throw new Error(`${label} is missing recovery marker: ${value}`);
  }
}

const drill = await text('deploy/production-backup-restore-drill.sh');
requireAll(drill, [
  'AL_SAAD_PRODUCTION_DATABASE_URL',
  'AL_SAAD_RESTORE_DATABASE_URL',
  'validate-recovery-target.mjs',
  'pg_dump',
  'pg_restore',
  '--clean',
  '--if-exists',
  '--exit-on-error',
  'verify-restored-database.sql',
  'compare-recovery-snapshots.mjs',
  'render-recovery-evidence.mjs',
], 'Production recovery drill');
if (/echo\s+.*AL_SAAD_(?:PRODUCTION|RESTORE)_DATABASE_URL/.test(drill)) {
  throw new Error('Recovery drill must never echo database URLs.');
}

const targetGuard = await text('deploy/validate-recovery-target.mjs');
requireAll(targetGuard, [
  'RESTORE_TO_ISOLATED_DRILL_DATABASE',
  'sourceIdentity === targetIdentity',
  "sslmode')?.toLowerCase() === 'disable'",
  'Production source must not be loopback/private/local',
], 'Recovery target guard');

const baseline = await text('deploy/collect-production-baseline.sql');
// Comments may explain which PII is intentionally excluded; inspect executable SQL only.
const executableBaseline = baseline
  .split('\n')
  .map((line) => line.replace(/--.*$/, ''))
  .join('\n')
  .toLowerCase();
for (const forbidden of ['email', 'phone', 'password', 'message_body', 'access_token', 'refresh_token']) {
  if (executableBaseline.includes(forbidden)) {
    throw new Error(`Aggregate baseline contains forbidden sensitive field marker: ${forbidden}`);
  }
}
requireAll(baseline, ['quran_surahs', 'quran_ayahs', 'users_count', 'active_file_records'], 'Aggregate recovery baseline');

const verify = await text('deploy/verify-restored-database.sql');
requireAll(verify, ['RAISE EXCEPTION', 'surah_count <> 114', 'ayah_count <> 6236', "'_prisma_migrations'"], 'Restored database assertions');

const compare = await text('deploy/compare-recovery-snapshots.mjs');
requireAll(compare, ['allowedKeys', 'mismatches', "status: mismatches.length === 0 ? 'match' : 'mismatch'"], 'Recovery aggregate comparison');

const evidence = await text('deploy/render-recovery-evidence.mjs');
requireAll(evidence, ['aggregate counts', 'Backup SHA-256', 'PENDING EXTERNAL REFERENCE'], 'Non-sensitive recovery evidence');

const liveWorkflow = await text('.github/workflows/production-live-smoke.yml');
requireAll(liveWorkflow, ['workflow_dispatch:', 'final-production-review.mjs'], 'Manual Production review workflow');
if (liveWorkflow.includes('pull_request:') || liveWorkflow.includes('push:')) {
  throw new Error('Production live/final review workflow must remain manual-only.');
}

const finalReview = await text('deploy/final-production-review.mjs');
requireAll(finalReview, ['/about', '/privacy', '/robots.txt', '/sitemap.xml', '/manifest.webmanifest', 'noindex', 'https://alsaad.app'], 'Final Production public review');

const rehearsal = await text('deploy/ci-recovery-rehearsal.sh');
requireAll(rehearsal, [
  'CircleCI-only recovery rehearsal',
  'al_saad_ci_restore',
  'Production recovery variables are forbidden',
  '--single-transaction',
  'DISPOSABLE_CI_ONLY',
  'productionRestoreVerified: false',
], 'Disposable CI recovery rehearsal');
const circle = await text('.circleci/config.yml');
requireAll(circle, ['bash deploy/ci-recovery-rehearsal.sh', 'destination: ci-recovery'], 'CI recovery integration');
await import('./recovery-parity-test.mjs');
await import('../deploy/github-backup-source-guard-test.mjs');
await import('./circleci-backup-contract-test.mjs');
const manualBackupWorkflow = await text('.github/workflows/db-baseline.yml');
requireAll(manualBackupWorkflow, ['mobile-production-backup:', 'github-actions-encrypted-backup.sh', 'retention-days: 7'], 'Manual backup job');

console.log('Al-Saad Production recovery and final-review contract passed without performing any destructive Production action.');
