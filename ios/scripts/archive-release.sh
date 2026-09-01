#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ARCHIVE_PATH="${AL_SAAD_ARCHIVE_PATH:-$ROOT_DIR/ios/build/AlSaad.xcarchive}"

bash "$ROOT_DIR/ios/scripts/release-signing-gate.sh"
bash "$ROOT_DIR/ios/scripts/testflight-readiness-gate.sh"

command -v xcodegen >/dev/null 2>&1 \
  || { echo "XcodeGen is required. Install it before archiving." >&2; exit 1; }
command -v xcodebuild >/dev/null 2>&1 \
  || { echo "xcodebuild is required. Run this on a Mac with Xcode installed." >&2; exit 1; }

mkdir -p "$(dirname "$ARCHIVE_PATH")"
rm -rf "$ARCHIVE_PATH"
xcodegen generate --spec "$ROOT_DIR/ios/project.yml"

xcodebuild \
  -project "$ROOT_DIR/ios/AlSaad.xcodeproj" \
  -scheme AlSaad \
  -configuration Release \
  -destination "generic/platform=iOS" \
  -archivePath "$ARCHIVE_PATH" \
  AL_SAAD_API_BASE_URL_VALUE="$AL_SAAD_IOS_API_URL" \
  DEVELOPMENT_TEAM="$AL_SAAD_APPLE_TEAM_ID" \
  CODE_SIGN_STYLE=Automatic \
  archive

AL_SAAD_ARCHIVE_PATH="$ARCHIVE_PATH" \
  bash "$ROOT_DIR/ios/scripts/verify-release-archive.sh"

echo "Al-Saad Release archive created and verified at: $ARCHIVE_PATH"
echo "Archive creation does not publish to TestFlight or the App Store."
