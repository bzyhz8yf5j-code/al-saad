#!/usr/bin/env bash
set -euo pipefail

for file in \
  ios/AlSaad/Nearby/NearbyMosqueModels.swift \
  ios/AlSaad/Nearby/NearbyLocationStore.swift \
  ios/AlSaad/Nearby/NearbyMosqueStore.swift \
  ios/AlSaad/Nearby/NearbyMosquesView.swift \
  ios/AlSaad/Networking/APIClient+Nearby.swift \
  ios/AlSaadTests/NearbyMosqueModelsTests.swift; do
  test -f "$file"
done

grep -Fq 'mosques/recent' ios/AlSaad/Networking/APIClient+Nearby.swift
grep -Fq 'mosques/nearby' ios/AlSaad/Networking/APIClient+Nearby.swift
grep -Fq 'mosques/directory' ios/AlSaad/Networking/APIClient+Nearby.swift
grep -Fq 'NearbyMosqueDirectoryResponse' ios/AlSaad/Nearby/NearbyMosqueModels.swift
grep -Fq 'directoryUnavailable' ios/AlSaad/Nearby/NearbyMosqueStore.swift
grep -Fq 'directoryWithoutDuplicates' ios/AlSaad/Nearby/NearbyMosqueStore.swift
grep -Fq 'الدليل المفتوح' ios/AlSaad/Nearby/NearbyMosquesView.swift
grep -Fq 'openstreetmap.org/copyright' ios/AlSaad/Nearby/NearbyMosquesView.swift
grep -Fq 'mosques/\(publicId)/confirm' ios/AlSaad/Networking/APIClient+Nearby.swift
grep -Fq 'isValidMosquePublicId' ios/AlSaad/Networking/APIClient+Nearby.swift
grep -Fq 'requestWhenInUseAuthorization' ios/AlSaad/Nearby/NearbyLocationStore.swift
grep -Fq 'requestedByUser' ios/AlSaad/Nearby/NearbyLocationStore.swift
grep -Fq 'requestLocation()' ios/AlSaad/Nearby/NearbyLocationStore.swift
grep -Fq 'NearbyMosquesView' ios/AlSaad/Community/CommunityHubView.swift
grep -Fq 'NSLocationWhenInUseUsageDescription' ios/project.yml
grep -Fq 'testMosquePublicIdentifierStaysInsideOnePathComponent' ios/AlSaadTests/NearbyMosqueModelsTests.swift

if grep -R -n -E 'UserDefaults.*(latitude|longitude|coordinate|location)' ios/AlSaad/Nearby --include='*.swift'; then
  echo "Nearby must not persist device coordinates in UserDefaults" >&2
  exit 1
fi

if grep -R -n -F 'startUpdatingLocation' ios/AlSaad/Nearby --include='*.swift'; then
  echo "Nearby must use one-shot location requests rather than continuous tracking" >&2
  exit 1
fi

if grep -R -n -E 'requestAlwaysAuthorization|allowsBackgroundLocationUpdates' ios/AlSaad/Nearby --include='*.swift'; then
  echo "Nearby must not request background or always-on location access" >&2
  exit 1
fi

echo "Al-Saad native mosque directory, deduplication, Nearby API, routing, validation, and one-shot location privacy gate passed."
