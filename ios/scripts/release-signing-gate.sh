#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
API_URL="${AL_SAAD_IOS_API_URL:-${AL_SAAD_API_BASE_URL_VALUE:-}}"
TEAM_ID="${AL_SAAD_APPLE_TEAM_ID:-${DEVELOPMENT_TEAM:-}}"

fail() {
  echo "Al-Saad iOS release gate: $*" >&2
  exit 1
}

[ -n "$API_URL" ] || fail "AL_SAAD_IOS_API_URL is required for a Release archive."
[ -n "$TEAM_ID" ] || fail "AL_SAAD_APPLE_TEAM_ID is required for a Release archive."

if ! [[ "$TEAM_ID" =~ ^[A-Z0-9]{10}$ ]]; then
  fail "Apple Team ID must be exactly 10 uppercase letters/digits."
fi

node - "$API_URL" <<'NODE'
const raw = process.argv[2];

function fail(message) {
  console.error(`Al-Saad iOS release gate: ${message}`);
  process.exit(1);
}

let url;
try {
  url = new URL(raw);
} catch {
  fail('production API URL is not a valid absolute URL.');
}

const host = url.hostname.toLowerCase();
const blockedNames = new Set([
  'localhost',
  '0.0.0.0',
  '127.0.0.1',
  '::1',
  'example.com',
  'www.example.com',
]);

function isPrivateIpv4(value) {
  const parts = value.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }
  return (
    parts[0] === 10 ||
    parts[0] === 127 ||
    (parts[0] === 169 && parts[1] === 254) ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168)
  );
}

if (url.protocol !== 'https:') fail('production API must use HTTPS.');
if (url.username || url.password) fail('production API URL must not contain credentials.');
if (url.pathname !== '/api/v1') fail('production API path must be exactly /api/v1.');
if (url.search || url.hash) fail('production API URL must not contain query or fragment.');
if (!host) fail('production API URL must contain a hostname.');
if (
  blockedNames.has(host) ||
  host.endsWith('.local') ||
  host.endsWith('.test') ||
  host.endsWith('.example') ||
  host.endsWith('.example.com') ||
  host.endsWith('.invalid') ||
  isPrivateIpv4(host)
) {
  fail('production API hostname must be a public production host.');
}
NODE

grep -Fq 'PRODUCT_BUNDLE_IDENTIFIER: org.alsaad.app' "$ROOT_DIR/ios/project.yml" \
  || fail "bundle identifier must remain org.alsaad.app."
grep -Fq 'ALSaadAPIBaseURL: "$(AL_SAAD_API_BASE_URL_VALUE)"' "$ROOT_DIR/ios/project.yml" \
  || fail "project.yml must inject ALSaadAPIBaseURL from a build setting."

echo "Al-Saad iOS production API and Apple signing input gate passed."
