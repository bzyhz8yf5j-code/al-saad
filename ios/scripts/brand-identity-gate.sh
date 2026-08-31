#!/usr/bin/env bash
set -euo pipefail

ROOT="${SRCROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
APP="$ROOT/AlSaad"
LOGIN="$APP/Auth/LoginView.swift"
BRAND="$APP/DesignSystem/AlSaadBrand.swift"
LOCK="$APP/DesignSystem/BRAND_LOCK.md"
LOGO="$APP/Resources/AlSaadApprovedLogo.png"

fail() {
  echo "❌ Al-Saad brand gate: $1" >&2
  exit 1
}

[[ -f "$LOGO" ]] || fail "approved logo asset is missing"
[[ -f "$BRAND" ]] || fail "central visual system is missing"
[[ -f "$LOCK" ]] || fail "brand lock document is missing"
[[ -f "$LOGIN" ]] || fail "LoginView.swift is missing"

grep -q 'AlSaadApprovedLogo' "$LOGIN" || fail "login screen is not using the approved integrated logo"

if grep -q 'Image(systemName: "moon.stars.fill")' "$LOGIN"; then
  fail "old placeholder logo returned to the login screen"
fi

if grep -R --include='*.swift' -n 'وقف رقمي وأثر باقٍ' "$APP" >/dev/null 2>&1; then
  fail "old waqf phrase returned to the basic iPhone identity"
fi

echo "✅ Al-Saad approved visual identity is locked."
