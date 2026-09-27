#!/usr/bin/env bash
# Native iPhone simulator review: no Apple signing or TestFlight publishing.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

command -v xcodegen >/dev/null 2>&1 || { echo "XcodeGen is required." >&2; exit 1; }
command -v xcodebuild >/dev/null 2>&1 || { echo "Run simulator tests on a Mac with Xcode." >&2; exit 1; }

API_URL="$(printenv AL_SAAD_REVIEW_API_URL || true)"
if [ -z "$API_URL" ]; then
  API_URL="https://al-saad-api-staging-bzyhz8yf5j.onrender.com/api/v1"
fi
node - "$API_URL" <<'NODE'
const raw = process.argv[2];
let url;
try { url = new URL(raw); } catch { throw new Error("Review API URL must be a valid absolute URL."); }
if (url.protocol !== "https:" || url.pathname !== "/api/v1" ||
    !url.hostname || url.username || url.password || url.search || url.hash) {
  throw new Error("Review API URL must be HTTPS with the exact /api/v1 path and no credentials.");
}
NODE

mkdir -p ios/build/reports
RESULT_BUNDLE="$ROOT_DIR/ios/build/reports/AlSaad.xcresult"
if [ -e "$RESULT_BUNDLE" ]; then
  echo "Delete the previous ios/build/reports/AlSaad.xcresult before retrying." >&2
  exit 1
fi

SIMULATOR_ID="$(xcrun simctl list devices available -j | python3 -c 'import json,sys; devices=json.load(sys.stdin)["devices"]; matches=[d["udid"] for group in devices.values() for d in group if d.get("isAvailable") and d.get("name","").startswith("iPhone")]; print(matches[0] if matches else "")')"
if [ -z "$SIMULATOR_ID" ]; then
  echo "No available iPhone Simulator on this Mac." >&2
  exit 1
fi

# Preserve logs and test results even if unit tests fail.
trap 'if [ -d "$RESULT_BUNDLE" ]; then ditto -c -k --keepParent "$RESULT_BUNDLE" "$ROOT_DIR/ios/build/reports/AlSaad.xcresult.zip" || true; fi' EXIT

set -o pipefail
xcodebuild \
  -project ios/AlSaad.xcodeproj \
  -scheme AlSaad \
  -configuration Debug \
  -sdk iphonesimulator \
  -destination "platform=iOS Simulator,id=$SIMULATOR_ID" \
  -resultBundlePath "$RESULT_BUNDLE" \
  AL_SAAD_API_BASE_URL_VALUE="$API_URL" \
  CODE_SIGNING_ALLOWED=NO \
  test 2>&1 | tee ios/build/reports/xcodebuild.log
