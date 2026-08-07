#!/usr/bin/env bash
set -euo pipefail

ROOT="ios/AlSaad"

if grep -R -n -E 'identifierForVendor|ASIdentifierManager|advertisingIdentifier' "$ROOT" --include='*.swift'; then
  echo "Forbidden device-tracking identifier found in iOS source" >&2
  exit 1
fi

if grep -R -n -E 'UserDefaults[^\n]*(accessToken|refreshToken|password|token)' "$ROOT" --include='*.swift'; then
  echo "Authentication secret appears to be stored in UserDefaults" >&2
  exit 1
fi

grep -q 'kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly' ios/AlSaad/Infrastructure/KeychainStore.swift
grep -q 'maximumPrayerNotifications = 60' ios/AlSaad/Prayer/LocalPrayerNotificationScheduler.swift
grep -q 'saad.prayer.' ios/AlSaad/Prayer/LocalPrayerNotificationScheduler.swift
grep -q 'PrayerCache' ios/AlSaad/Prayer/PrayerStore.swift
grep -q 'ALSaadAPIBaseURL' ios/project.yml

echo "Al-Saad iOS foundation security and local-notification gate passed."
