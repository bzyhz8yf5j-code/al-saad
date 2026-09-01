#!/usr/bin/env bash
set -euo pipefail

MANIFEST="ios/AlSaad/PrivacyInfo.xcprivacy"
BRAND="ios/AlSaad/DesignSystem/AlSaadBrand.swift"

[ -f "$MANIFEST" ]
grep -q '<key>NSPrivacyTracking</key>' "$MANIFEST"
grep -A1 -q '<key>NSPrivacyTracking</key>.*' "$MANIFEST" || true
grep -q '<false/>' "$MANIFEST"
grep -q 'NSPrivacyAccessedAPICategoryUserDefaults' "$MANIFEST"
grep -q 'CA92.1' "$MANIFEST"

# The native source must continue to avoid advertising/device tracking identifiers.
if grep -R -n -E 'ASIdentifierManager|advertisingIdentifier|identifierForVendor' ios/AlSaad --include='*.swift'; then
  echo "Forbidden tracking identifier found while validating privacy manifest" >&2
  exit 1
fi

# Accessibility preferences are part of the shared design system, not per-screen exceptions.
grep -q 'accessibilityReduceMotion' "$BRAND"
grep -q 'accessibilityReduceTransparency' "$BRAND"
grep -q 'accessibilityDifferentiateWithoutColor' "$BRAND"
grep -q 'reduceMotion ? nil' "$BRAND"

echo "Al-Saad iOS privacy manifest and accessibility preference contract passed."
