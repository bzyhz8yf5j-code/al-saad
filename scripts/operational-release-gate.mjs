import { access, readFile } from 'node:fs/promises';

async function text(path) {
  return readFile(path, 'utf8');
}

async function requireFile(path) {
  await access(path);
}

function requireAll(source, values, label) {
  for (const value of values) {
    if (!source.includes(value)) {
      throw new Error(`${label} is missing required operational marker: ${value}`);
    }
  }
}

function forbidAny(source, values, label) {
  for (const value of values) {
    if (source.includes(value)) {
      throw new Error(`${label} contains forbidden operational marker: ${value}`);
    }
  }
}

for (const path of [
  'deploy/MAIN_BRANCH_PROTECTION.md',
  'deploy/PRODUCTION_READINESS.md',
  'deploy/production-smoke.mjs',
  'deploy/final-production-review.mjs',
  'deploy/production-backup-restore-drill.sh',
  'deploy/collect-production-baseline.sql',
  'deploy/compare-recovery-snapshots.mjs',
  'deploy/validate-recovery-target.mjs',
  'deploy/verify-restored-database.sql',
  '.github/workflows/production-live-smoke.yml',
  'render-production.yaml',
  'deploy/RENDER_PRODUCTION.md',
  'release/1.0-launch-decision.md',
  'ios/scripts/release-signing-gate.sh',
  'ios/scripts/archive-release.sh',
  'ios/project.yml',
  'ios/AlSaad/Infrastructure/AppConfig.swift',
]) {
  await requireFile(path);
}

const liveWorkflow = await text('.github/workflows/production-live-smoke.yml');
requireAll(
  liveWorkflow,
  ['workflow_dispatch:', 'Run read-only production smoke', 'node deploy/production-smoke.mjs', 'node deploy/final-production-review.mjs'],
  'Manual production smoke workflow',
);
for (const forbidden of ['pull_request:', 'push:']) {
  if (liveWorkflow.includes(forbidden)) {
    throw new Error(`Production live smoke must remain manual-only; found ${forbidden}`);
  }
}

const smoke = await text('deploy/production-smoke.mjs');
requireAll(
  smoke,
  [
    "method: 'GET'",
    "url.protocol !== 'https:'",
    "api.pathname !== '/api/v1'",
    '/health/ready',
    'database',
    'strict-transport-security',
    'x-content-type-options',
  ],
  'Production live smoke',
);
if (/method:\s*['"](?:POST|PUT|PATCH|DELETE)['"]/i.test(smoke)) {
  throw new Error('Production live smoke must not contain mutating HTTP methods');
}

const finalReview = await text('deploy/final-production-review.mjs');
requireAll(finalReview, ['/about', '/privacy', '/robots.txt', '/sitemap.xml', '/manifest.webmanifest', 'noindex'], 'Final Production review');
if (/method:\s*['"](?:POST|PUT|PATCH|DELETE)['"]/i.test(finalReview)) {
  throw new Error('Final Production review must remain GET-only.');
}

const renderProduction = await text('render-production.yaml');
requireAll(
  renderProduction,
  [
    'name: al-saad-api-production',
    'name: al-saad-web-production',
    'plan: 0.5c-512mb',
    'region: frankfurt',
    'autoDeployTrigger: checksPass',
    'npm --prefix backend run test:production-env',
    'preDeployCommand:',
    'npx prisma migrate deploy --config ./prisma.config.ts',
    'npm --prefix backend run prisma:seed',
    'healthCheckPath: /api/v1/health/ready',
    'mountPath: /var/data/al-saad-media',
    'sizeGB: 1',
    'key: DATABASE_URL',
    'sync: false',
    'key: AL_SAAD_WEB_HOSTNAME',
    'export CORS_ORIGINS="https://${AL_SAAD_WEB_HOSTNAME}"',
    'key: DEPLOYMENT_ENV',
    'value: production',
    'key: DELIVERY_TEST_MODE',
    'value: "false"',
    'npm --prefix web run test:production-env',
    'npm --prefix web run typecheck',
    'npm --prefix web run build',
    'export AL_SAAD_API_URL="https://${AL_SAAD_API_HOSTNAME}/api/v1"',
    'export NEXT_PUBLIC_SITE_URL="https://${AL_SAAD_SITE_HOSTNAME}"',
    'key: AL_SAAD_DEPLOYMENT_ENV',
    'key: AL_SAAD_API_HOSTNAME',
    'key: AL_SAAD_SITE_HOSTNAME',
    'envVarKey: RENDER_EXTERNAL_HOSTNAME',
    'key: AL_SAAD_CSRF_SECRET',
    'generateValue: true',
  ],
  'Render production Blueprint',
);
if (/DATABASE_URL\s*[:=]\s*postgres/i.test(renderProduction)) {
  throw new Error('Render production Blueprint must never embed a database connection string');
}
if (/PASSWORD\s*[:=]/i.test(renderProduction)) {
  throw new Error('Render production Blueprint must never embed plaintext password fields');
}
const syncFalseCount = (renderProduction.match(/sync:\s*false/g) ?? []).length;
if (syncFalseCount !== 1) {
  throw new Error(`Render production Blueprint must prompt only for DATABASE_URL; found ${syncFalseCount} sync:false entries`);
}

const renderDoc = await text('deploy/RENDER_PRODUCTION.md');
requireAll(
  renderDoc,
  [
    'render-production.yaml',
    'Supabase',
    'al_saad_app',
    'al-saad-api-production',
    'al-saad-web-production',
    'prisma migrate deploy',
    'persistent disk',
    'DATABASE_URL',
    'RENDER_EXTERNAL_HOSTNAME',
    'AL_SAAD_API_URL',
    'NEXT_PUBLIC_SITE_URL',
    'AL_SAAD_CSRF_SECRET',
    'Production Live Smoke',
    'No-Go',
  ],
  'Render production handoff',
);

const productionReadiness = await text('deploy/PRODUCTION_READINESS.md');
requireAll(
  productionReadiness,
  [
    'الحالة الإنتاجية المتحققة',
    'Production Live Smoke',
    'Final Production review',
    'production-backup-restore-drill.sh',
    'persistent storage',
    'Protect main',
    'Production backup/restore drill',
    'SMS OTP',
  ],
  'Verified production readiness record',
);
forbidAny(
  productionReadiness,
  ['الحماية الفعلية ما زالت حاجزًا تشغيليًا', 'metadata الحالية لـ`main` ما زالت تعرض `protected: false`'],
  'Verified production readiness state',
);

const iosProject = await text('ios/project.yml');
requireAll(
  iosProject,
  [
    'ALSaadAPIBaseURL: "$(AL_SAAD_API_BASE_URL_VALUE)"',
    'AL_SAAD_API_BASE_URL_VALUE: "http://127.0.0.1:3000/api/v1"',
    'AL_SAAD_API_BASE_URL_VALUE: "AL_SAAD_RELEASE_API_REQUIRED"',
    'release-signing-gate.sh',
  ],
  'iOS release configuration',
);
if (iosProject.includes('ALSaadAPIBaseURL: "http://127.0.0.1:3000/api/v1"')) {
  throw new Error('iOS Info.plist must not hardcode the development API for Release archives');
}

const appConfig = await text('ios/AlSaad/Infrastructure/AppConfig.swift');
requireAll(appConfig, ['validatedAPIURL', 'components.path == "/api/v1"', 'scheme == "https"', 'loopbackHosts', 'AL_SAAD_RELEASE_API_REQUIRED'], 'iOS runtime API boundary');

const signingGate = await text('ios/scripts/release-signing-gate.sh');
requireAll(signingGate, ['AL_SAAD_IOS_API_URL', 'AL_SAAD_APPLE_TEAM_ID', "url.protocol !== 'https:'", "url.pathname !== '/api/v1'", 'org.alsaad.app'], 'iOS signing gate');

const archive = await text('ios/scripts/archive-release.sh');
requireAll(archive, ['release-signing-gate.sh', 'xcodegen generate', '-configuration Release', 'generic/platform=iOS', 'AL_SAAD_API_BASE_URL_VALUE="$AL_SAAD_IOS_API_URL"', 'DEVELOPMENT_TEAM="$AL_SAAD_APPLE_TEAM_ID"'], 'iOS archive contract');

const protection = await text('deploy/MAIN_BRANCH_PROTECTION.md');
requireAll(protection, ['Ruleset ID: `21962866`', 'Protect main', 'الحالة: Active', 'لا يوجد bypass روتيني', 'Verify release contract and required gates', 'Issue #31'], 'Main protection verified state');

const release = await text('release/1.0-readiness.md');
requireAll(release, ['Production Live Smoke', 'Final Production review', 'production-backup-restore-drill.sh', 'release-signing-gate.sh', 'archive-release.sh', 'Protect main', 'Production backup/restore drill', 'release/1.0-launch-decision.md'], 'Release operational handoff');

const decision = await text('release/1.0-launch-decision.md');
requireAll(decision, ['Production backup/restore drill', 'Apple signing/TestFlight', 'APNs real delivery', 'SMS OTP real delivery', 'Final Production review', 'Release commit', 'Release tag'], 'Launch decision handoff');
const pendingDecision = decision.includes('> **Status: PENDING**');
const approvedDecision = decision.includes('> **Status: APPROVED**');
if (pendingDecision === approvedDecision) throw new Error('Launch decision must contain exactly one supported status: PENDING or APPROVED');

if (pendingDecision) {
  requireAll(iosProject, ['MARKETING_VERSION: "0.5.0"'], 'Pending iOS release version');
  requireAll(decision, ['Release tag: `PENDING`'], 'Pending launch decision');
} else {
  requireAll(iosProject, ['MARKETING_VERSION: "1.0.0"'], 'Approved iOS release version');
  requireAll(decision, ['Release tag: `v1.0.0`'], 'Approved launch decision');
  forbidAny(decision, ['Release date: `PENDING`', 'Release scope: `PENDING`', 'Release commit: `PENDING`', '| PENDING |'], 'Approved launch decision');
}

await import('./recovery-drill-gate.mjs');

console.log(`Al-Saad operational release hardening gate passed with verified Production/main protection, recovery tooling, and launch decision ${pendingDecision ? 'PENDING' : 'APPROVED'}.`);
