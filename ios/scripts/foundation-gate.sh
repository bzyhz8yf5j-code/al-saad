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
grep -q 'updatePrayerSettings' ios/AlSaad/Networking/APIClient.swift
grep -q 'PrayerSettingsEditorView' ios/AlSaad/Prayer/MihrabView.swift
grep -q 'requestWhenInUseAuthorization' ios/AlSaad/Prayer/LocationPermissionStore.swift
grep -q 'NSLocationWhenInUseUsageDescription' ios/project.yml
grep -q 'security/sessions' ios/AlSaad/Networking/APIClient.swift
grep -q 'SecurityCenterView' ios/AlSaad/Member/AccountView.swift
grep -q 'PhotosPicker' ios/AlSaad/Member/ProfileAvatarEditor.swift
grep -q 'members/.*avatar' ios/AlSaad/Networking/APIClient.swift
grep -q 'scenePhase' ios/AlSaad/App/AlSaadApp.swift
grep -q 'ALSaadAPIBaseURL' ios/project.yml

echo "Al-Saad iOS v0.2 security, prayer settings, account, and local-notification gate passed."
