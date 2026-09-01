#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ARCHIVE_PATH="${AL_SAAD_ARCHIVE_PATH:-$ROOT_DIR/ios/build/AlSaad.xcarchive}"
EXPORT_PATH="${AL_SAAD_EXPORT_PATH:-$ROOT_DIR/ios/build/app-store-export}"

fail() { echo "App Store export failed: $*" >&2; exit 1; }

[ -n "${AL_SAAD_APPLE_TEAM_ID:-}" ] || fail "AL_SAAD_APPLE_TEAM_ID is required"
[[ "$AL_SAAD_APPLE_TEAM_ID" =~ ^[A-Z0-9]{10}$ ]] || fail "Apple Team ID must be 10 uppercase letters/digits"
command -v xcodebuild >/dev/null 2>&1 || fail "xcodebuild is required"

AL_SAAD_ARCHIVE_PATH="$ARCHIVE_PATH" bash "$ROOT_DIR/ios/scripts/verify-release-archive.sh"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
EXPORT_OPTIONS="$TMP_DIR/ExportOptions.plist"
cat > "$EXPORT_OPTIONS" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key>
  <string>app-store-connect</string>
  <key>destination</key>
  <string>export</string>
  <key>signingStyle</key>
  <string>automatic</string>
  <key>teamID</key>
  <string>${AL_SAAD_APPLE_TEAM_ID}</string>
  <key>manageAppVersionAndBuildNumber</key>
  <false/>
  <key>uploadSymbols</key>
  <true/>
</dict>
</plist>
PLIST

rm -rf "$EXPORT_PATH"
mkdir -p "$EXPORT_PATH"
xcodebuild -exportArchive \
  -archivePath "$ARCHIVE_PATH" \
  -exportPath "$EXPORT_PATH" \
  -exportOptionsPlist "$EXPORT_OPTIONS"

IPA="$(find "$EXPORT_PATH" -maxdepth 1 -type f -name '*.ipa' -print -quit)"
[ -n "$IPA" ] || fail "xcodebuild completed but no IPA was produced"
echo "Al-Saad App Store IPA exported locally: $IPA"
echo "No upload was performed. Upload to TestFlight remains an explicit App Store Connect action."
