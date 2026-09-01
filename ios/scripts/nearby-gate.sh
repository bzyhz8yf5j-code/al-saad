#!/usr/bin/env bash
set -euo pipefail

ROOT="ios/AlSaad/Nearby"

for file in \
  "$ROOT/NearbyMosqueModels.swift" \
  "$ROOT/NearbyLocationStore.swift" \
  "$ROOT/NearbyMosqueStore.swift" \
  "$ROOT/NearbyMosquesView.swift" \
  "ios/AlSaad/Networking/APIClient+Nearby.swift" \
  "ios/AlSaadTests/NearbyMosqueModelsTests.swift"; do
  test -f "$file"
done

grep -q 'mosques/recent' ios/AlSaad/Networking/APIClient+Nearby.swift
grep -q 'mosques/nearby' ios/AlSaad/Networking/APIClient+Nearby.swift
grep -q 'mosques/\\(publicId)/confirm' ios/AlSaad/Networking/APIClient+Nearby.swift
grep -q 'isValidMosquePublicId' ios/AlSaad/Networking/APIClient+Nearby.swift
grep -q 'requestWhenInUseAuthorization' "$ROOT/NearbyLocationStore.swift"
grep -q 'requestedByUser' "$ROOT/NearbyLocationStore.swift
grep -q 'requestLocation()' "$ROOT/NearbyLocationStore.swift
grep -q 'NearbyMosquesView' ios/AlSaad/Community/CommunityHubView.swift
grep -q 'NSLocationWhenInUseUsageDescription' ios/project.yml
grep -q 'testMosquePublicIdentifierStaysInsideOnePathComponent' ios/AlSaadTests/NearbyMosqueModelsTests.swift

if grep -R -n -E 'UserDefaults.*(latitude|longitude|coordinate|location)' "$ROOT" --include='*.swift'; then
  echo "Nearby must not persist device coordinates in UserDefaults" >&2
  exit 1
fi

if grep -R -n 'startUpdatingLocation' "$ROOT" --include='*.swift'; then
  echo "Nearby must use one-shot location requests rather than continuous tracking" >&2
  exit 1
fi

if grep -R -n -E 'requestAlwaysAuthorization|allowsBackgroundLocationUpdates' "$ROOT" --include='*.swift'; then
  echo "Nearby must not request background or always-on location access" >&2
  exit 1
fi

echo "Al-Saad native Nearby mosque API, routing, validation, and one-shot location privacy gate passed."
