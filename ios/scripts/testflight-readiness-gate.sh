#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
fail() { echo "TestFlight readiness gate failed: $*" >&2; exit 1; }

for path in \
  "$ROOT_DIR/ios/project.yml" \
  "$ROOT_DIR/ios/AlSaad/PrivacyInfo.xcprivacy" \
  "$ROOT_DIR/ios/scripts/archive-release.sh" \
  "$ROOT_DIR/ios/scripts/verify-release-archive.sh" \
  "$ROOT_DIR/ios/scripts/export-app-store-ipa.sh" \
  "$ROOT_DIR/ios/release/APP_STORE_CONNECT_HANDOFF.md" \
  "$ROOT_DIR/ios/release/APP_STORE_PRIVACY_HANDOFF.md" \
  "$ROOT_DIR/ios/release/TESTFLIGHT_DEVICE_SMOKE.md" \
  "$ROOT_DIR/ios/release/AppStoreMetadata/ar-SA.md"; do
  [ -f "$path" ] || fail "missing required release file: ${path#$ROOT_DIR/}"
done

PROJECT="$(cat "$ROOT_DIR/ios/project.yml")"
grep -q 'PRODUCT_BUNDLE_IDENTIFIER: org.alsaad.app' <<<"$PROJECT" || fail "bundle identifier contract missing"
grep -Eq 'MARKETING_VERSION: "(0\.5\.0|1\.0\.0)"' <<<"$PROJECT" || fail "marketing version must be 0.5.0 candidate or 1.0.0 approved"
grep -q 'ITSAppUsesNonExemptEncryption: false' <<<"$PROJECT" || fail "export compliance marker missing"
grep -q 'CFBundleDevelopmentRegion: "ar"' <<<"$PROJECT" || fail "Arabic development region missing"

MANIFEST="$(cat "$ROOT_DIR/ios/AlSaad/PrivacyInfo.xcprivacy")"
grep -q '<key>NSPrivacyTracking</key>' <<<"$MANIFEST" || fail "privacy manifest tracking declaration missing"
grep -q '<false/>' <<<"$MANIFEST" || fail "privacy manifest must declare tracking false"

for script in verify-release-archive.sh export-app-store-ipa.sh archive-release.sh; do
  bash -n "$ROOT_DIR/ios/scripts/$script" || fail "$script has invalid shell syntax"
done

METADATA="$(cat "$ROOT_DIR/ios/release/AppStoreMetadata/ar-SA.md")"
for marker in 'https://alsaad.app/support' 'https://alsaad.app/privacy' 'https://alsaad.app' 'السعد'; do
  grep -q "$marker" <<<"$METADATA" || fail "App Store Arabic metadata missing: $marker"
done
if grep -Eqi 'TODO|example\.com|PENDING URL' <<<"$METADATA"; then
  fail "App Store metadata contains placeholder text"
fi

DECISION="$(cat "$ROOT_DIR/release/1.0-launch-decision.md")"
grep -q '| Remote APNs | DEFERRED' <<<"$DECISION" || fail "Remote APNs must be explicitly deferred for this 1.0 candidate"
grep -q '| SMS OTP | DEFERRED' <<<"$DECISION" || fail "SMS OTP must be explicitly deferred for this 1.0 candidate"

node "$ROOT_DIR/ios/scripts/app-store-metadata-gate.mjs"
echo "Al-Saad TestFlight/App Store source handoff is complete; signing, archive, upload and device review remain external operations."
