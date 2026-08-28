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

for (const path of [
  'deploy/MAIN_BRANCH_PROTECTION.md',
  'deploy/production-smoke.mjs',
  '.github/workflows/production-live-smoke.yml',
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
  ['workflow_dispatch:', 'Run read-only production smoke', 'node deploy/production-smoke.mjs'],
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

const iosProject = await text('ios/project.yml');
requireAll(
  iosProject,
  [
    'ALSaadAPIBaseURL: "$(AL_SAAD_API_BASE_URL_VALUE)"',
    'AL_SAAD_API_BASE_URL_VALUE: "http://127.0.0.1:3000/api/v1"',
    'AL_SAAD_API_BASE_URL_VALUE: "AL_SAAD_RELEASE_API_REQUIRED"',
    'release-signing-gate.sh',
    'MARKETING_VERSION: "0.5.0"',
  ],
  'iOS release configuration',
);
if (iosProject.includes('ALSaadAPIBaseURL: "http://127.0.0.1:3000/api/v1"')) {
  throw new Error('iOS Info.plist must not hardcode the development API for Release archives');
}

const appConfig = await text('ios/AlSaad/Infrastructure/AppConfig.swift');
requireAll(
  appConfig,
  [
    'validatedAPIURL',
    'components.path == "/api/v1"',
    'scheme == "https"',
    'loopbackHosts',
    'AL_SAAD_RELEASE_API_REQUIRED',
  ],
  'iOS runtime API boundary',
);

const signingGate = await text('ios/scripts/release-signing-gate.sh');
requireAll(
  signingGate,
  [
    'AL_SAAD_IOS_API_URL',
    'AL_SAAD_APPLE_TEAM_ID',
    "url.protocol !== 'https:'",
    "url.pathname !== '/api/v1'",
    'org.alsaad.app',
  ],
  'iOS signing gate',
);

const archive = await text('ios/scripts/archive-release.sh');
requireAll(
  archive,
  [
    'release-signing-gate.sh',
    'xcodegen generate',
    '-configuration Release',
    'generic/platform=iOS',
    'AL_SAAD_API_BASE_URL_VALUE="$AL_SAAD_IOS_API_URL"',
    'DEVELOPMENT_TEAM="$AL_SAAD_APPLE_TEAM_ID"',
  ],
  'iOS archive contract',
);

const protection = await text('deploy/MAIN_BRANCH_PROTECTION.md');
requireAll(
  protection,
  ['protected: false', 'Prevent force-push', 'No-Go'],
  'Main protection operational blocker',
);

const release = await text('release/1.0-readiness.md');
requireAll(
  release,
  [
    'Production Live Smoke',
    'release-signing-gate.sh',
    'archive-release.sh',
    'Issue #31',
    'قرار الإصدار',
  ],
  'Release operational handoff',
);

console.log('Al-Saad operational release hardening gate passed.');
