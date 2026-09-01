#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ARCHIVE_PATH="${AL_SAAD_ARCHIVE_PATH:-$ROOT_DIR/ios/build/AlSaad.xcarchive}"
APP_PATH="$ARCHIVE_PATH/Products/Applications/AlSaad.app"
PLIST="$APP_PATH/Info.plist"
PLIST_BUDDY="/usr/libexec/PlistBuddy"

fail() { echo "Release archive verification failed: $*" >&2; exit 1; }

[ -d "$ARCHIVE_PATH" ] || fail "archive not found at $ARCHIVE_PATH"
[ -d "$APP_PATH" ] || fail "AlSaad.app not found inside archive"
[ -f "$PLIST" ] || fail "Info.plist missing from archived app"
[ -x "$PLIST_BUDDY" ] || fail "PlistBuddy is required on macOS"
command -v codesign >/dev/null 2>&1 || fail "codesign is required"

read_plist() { "$PLIST_BUDDY" -c "Print :$1" "$PLIST" 2>/dev/null || true; }

BUNDLE_ID="$(read_plist CFBundleIdentifier)"
DISPLAY_NAME="$(read_plist CFBundleDisplayName)"
VERSION="$(read_plist CFBundleShortVersionString)"
BUILD="$(read_plist CFBundleVersion)"
API_URL="$(read_plist ALSaadAPIBaseURL)"
EXPORT_ENCRYPTION="$(read_plist ITSAppUsesNonExemptEncryption)"

[ "$BUNDLE_ID" = "org.alsaad.app" ] || fail "unexpected bundle identifier: $BUNDLE_ID"
[ "$DISPLAY_NAME" = "السعد" ] || fail "unexpected display name"
[[ "$VERSION" =~ ^(0\.5\.0|1\.0\.0)$ ]] || fail "unexpected marketing version: $VERSION"
[[ "$BUILD" =~ ^[1-9][0-9]*$ ]] || fail "build number must be a positive integer"
[ "$EXPORT_ENCRYPTION" = "false" ] || [ "$EXPORT_ENCRYPTION" = "NO" ] || fail "ITSAppUsesNonExemptEncryption must be false"

[ -n "${AL_SAAD_IOS_API_URL:-}" ] || fail "AL_SAAD_IOS_API_URL is required to verify the archived endpoint"
[ "$API_URL" = "$AL_SAAD_IOS_API_URL" ] || fail "archived API URL does not match release input"
case "$API_URL" in
  https://*/api/v1) ;;
  *) fail "archived API URL must be public HTTPS ending in /api/v1" ;;
esac
case "$API_URL" in
  *localhost*|*127.0.0.1*|*AL_SAAD_RELEASE_API_REQUIRED*|*example.*) fail "archived API URL contains a forbidden release host/marker" ;;
esac

[ -f "$APP_PATH/PrivacyInfo.xcprivacy" ] || fail "PrivacyInfo.xcprivacy is missing from the archived app"
codesign --verify --deep --strict "$APP_PATH" || fail "codesign verification failed"

ENTITLEMENTS="$(codesign -d --entitlements :- "$APP_PATH" 2>/dev/null || true)"
if grep -q 'aps-environment' <<<"$ENTITLEMENTS"; then
  fail "Remote APNs entitlement is present while APNs is deferred for 1.0"
fi

printf 'Verified Al-Saad archive: bundle=%s version=%s build=%s API=%s privacy=present APNs=deferred\n' \
  "$BUNDLE_ID" "$VERSION" "$BUILD" "$API_URL"
