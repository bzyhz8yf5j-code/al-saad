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
grep -q 'AlSaadAvatarFallback' ios/AlSaad/Member/MemberAvatarView.swift
grep -q 'Image("AlSaadApprovedLogo")' ios/AlSaad/Member/MemberAvatarView.swift
grep -q 'AlSaadAvatarFallback(size: 104)' ios/AlSaad/Member/ProfileAvatarEditor.swift
if grep -q 'person.crop.circle.fill' ios/AlSaad/Member/MemberAvatarView.swift ios/AlSaad/Member/ProfileAvatarEditor.swift; then
  echo "Native member avatar fallback must use the approved Al-Saad logo" >&2
  exit 1
fi
grep -q 'members/.*avatar' ios/AlSaad/Networking/APIClient.swift
grep -q 'scenePhase' ios/AlSaad/App/AlSaadApp.swift

# Approved navy + gold identity gate.
grep -q 'static let navy = Color(red: 10 / 255, green: 35 / 255, blue: 66 / 255)' ios/AlSaad/DesignSystem/AlSaadBrand.swift
grep -q 'static let navyDeep = Color(red: 6 / 255, green: 23 / 255, blue: 45 / 255)' ios/AlSaad/DesignSystem/AlSaadBrand.swift
grep -q 'static let gold = Color(red: 212 / 255, green: 166 / 255, blue: 70 / 255)' ios/AlSaad/DesignSystem/AlSaadBrand.swift
grep -q '.tint(AlSaadBrand.gold)' ios/AlSaad/App/AlSaadApp.swift

# Prelaunch resilience: native reachability is informational only and never queues/replays mutations.
grep -q 'NWPathMonitor' ios/AlSaad/Infrastructure/ConnectivityStore.swift
grep -q '@Published private(set) var isConnected' ios/AlSaad/Infrastructure/ConnectivityStore.swift
grep -q 'isConstrained' ios/AlSaad/Infrastructure/ConnectivityStore.swift
grep -q 'ConnectivityBanner' ios/AlSaad/App/RootView.swift
grep -q 'environmentObject(connectivity)' ios/AlSaad/App/AlSaadApp.swift
grep -q 'connectivity.start()' ios/AlSaad/App/AlSaadApp.swift

grep -q 'private var refreshTask: Task<Void, Error>?' ios/AlSaad/Networking/APIClient.swift
grep -q 'currentAccessToken != accessTokenUsed' ios/AlSaad/Networking/APIClient.swift
grep -q 'path == "auth/refresh"' ios/AlSaad/Networking/APIClient.swift
grep -q 'SessionExpirationCenter.shared.expire' ios/AlSaad/Networking/APIClient.swift
grep -q 'SessionExpirationCenter.shared.register' ios/AlSaad/Auth/SessionStore.swift
grep -q 'testConcurrentAuthenticatedRequestsShareOneRefresh' ios/AlSaadTests/APIClientAuthenticationTests.swift
grep -q 'testRejectedRefreshSignsSessionOut' ios/AlSaadTests/APIClientAuthenticationTests.swift

# Simulator network tests isolate credentials from unsigned Keychain entitlements.
# The shipped app still defaults to system Keychain storage.
grep -q 'tokenStore: any AuthenticationTokenStore = KeychainAuthenticationTokenStore()' ios/AlSaad/Networking/APIClient.swift
grep -q 'KeychainStore.set(value, for: key)' ios/AlSaad/Infrastructure/AuthenticationTokenStore.swift
grep -q 'InMemoryAuthTokenStore' ios/AlSaadTests/APIClientAuthenticationTests.swift
if grep -q 'try KeychainStore.set' ios/AlSaadTests/APIClientAuthenticationTests.swift; then
  echo "Unit tests must use isolated token storage; do not require simulator Keychain entitlements" >&2
  exit 1
fi

grep -q 'users/me/profile' ios/AlSaad/Networking/APIClient+AccountSocial.swift
grep -q 'users/me/privacy' ios/AlSaad/Networking/APIClient+AccountSocial.swift
grep -q 'notifications/preferences/me' ios/AlSaad/Networking/APIClient+AccountSocial.swift
grep -q 'members/search' ios/AlSaad/Networking/APIClient+AccountSocial.swift
grep -q 'users/me/blocks' ios/AlSaad/Networking/APIClient+AccountSocial.swift
grep -q 'conversations/direct' ios/AlSaad/Networking/APIClient+AccountSocial.swift
grep -q 'sendDirectMessage' ios/AlSaad/Networking/APIClient+AccountSocial.swift
grep -q 'AccountSettingsView' ios/AlSaad/Member/AccountView.swift
grep -q 'BlockedMembersView' ios/AlSaad/Member/AccountView.swift
grep -q 'MessagesInboxView' ios/AlSaad/App/RootView.swift
grep -q 'GroupsView()' ios/AlSaad/App/RootView.swift
grep -q 'MushafView()' ios/AlSaad/App/RootView.swift
grep -q 'showNoorOnboarding' ios/AlSaad/Auth/SessionStore.swift
grep -q 'NoorOnboardingView' ios/AlSaad/App/RootView.swift
grep -q 'أهلاً بك في السعد' ios/AlSaad/Member/NoorOnboardingView.swift
grep -q 'الدخول إلى الرئيسية' ios/AlSaad/Member/NoorOnboardingView.swift
grep -q 'ابدأ بالقرآن الكريم' ios/AlSaad/Member/NoorOnboardingView.swift
grep -q 'GroupsView()' ios/AlSaad/Member/NoorOnboardingView.swift
grep -q 'NearbyMosquesView()' ios/AlSaad/Member/NoorOnboardingView.swift

grep -q 'notifications/unread-count' ios/AlSaad/Networking/APIClient+Community.swift
grep -q 'notifications/read-all' ios/AlSaad/Networking/APIClient+Community.swift
grep -q 'group-invitations' ios/AlSaad/Networking/APIClient+Community.swift
grep -q 'groups/' ios/AlSaad/Networking/APIClient+Community.swift
grep -q 'reports/users' ios/AlSaad/Networking/APIClient+Community.swift
grep -q 'reports/messages' ios/AlSaad/Networking/APIClient+Community.swift
grep -q 'reports/groups' ios/AlSaad/Networking/APIClient+Community.swift
grep -q 'NotificationCenterView' ios/AlSaad/Member/NoorView.swift
grep -q 'CommunityHubView' ios/AlSaad/Member/NoorView.swift
grep -q 'MihrabView()' ios/AlSaad/Member/NoorView.swift
grep -q 'GroupsView' ios/AlSaad/Member/NoorView.swift
grep -q 'MemberDirectoryView' ios/AlSaad/Community/CommunityHubView.swift
if grep -Eq 'GroupsView|FamilyView|RahmatView' ios/AlSaad/Community/CommunityHubView.swift; then
  echo "CommunityHub must not duplicate councils, family or Rahmat destinations" >&2
  exit 1
fi
if grep -Eq 'الشجرة|SaadTreeGraphic|case tree' ios/AlSaad/Member/AccountView.swift ios/AlSaad/Member/SaadImpactView.swift; then
  echo "Saad Tree must stay out of the current iPhone UI" >&2
  exit 1
fi
if grep -q 'Text(initial)' ios/AlSaad/Member/AccountView.swift; then
  echo "Account hero must not return to a first-letter avatar fallback" >&2
  exit 1
fi
grep -q 'ReportSheet' ios/AlSaad/Member/MemberProfileView.swift
grep -q 'ReportSheet' ios/AlSaad/Messaging/ChatView.swift
grep -q 'ReportSheet' ios/AlSaad/Community/GroupDetailView.swift

grep -q 'reports/decisions/me' ios/AlSaad/Networking/APIClient+ModerationHistory.swift
grep -q 'reports/appeals/me' ios/AlSaad/Networking/APIClient+ModerationHistory.swift
grep -q 'createModerationAppeal' ios/AlSaad/Networking/APIClient+ModerationHistory.swift
grep -q 'moderationPathComponent' ios/AlSaad/Networking/APIClient+ModerationHistory.swift
grep -q 'async let reportsRequest' ios/AlSaad/Moderation/ModerationHistoryStore.swift
grep -q 'testModerationIdentifierStaysInsideOnePathComponent' ios/AlSaadTests/APIClientAuthenticationTests.swift
if grep -q '\.urlPathAllowed' ios/AlSaad/Networking/APIClient+ModerationHistory.swift; then
  echo "Moderation identifiers must not use the broad URL path character set" >&2
  exit 1
fi
grep -q 'ModerationHistoryView' ios/AlSaad/Member/AccountView.swift
grep -q 'NotificationDestination.parse' ios/AlSaad/Notifications/NotificationCenterView.swift
grep -q 'trimmed.hasPrefix("/")' ios/AlSaad/Notifications/NotificationActionRouter.swift
grep -q '!trimmed.hasPrefix("//")' ios/AlSaad/Notifications/NotificationActionRouter.swift
if grep -q 'https://' ios/AlSaad/Notifications/NotificationActionRouter.swift; then
  echo "Notification router must not contain allowlisted external origins" >&2
  exit 1
fi

# Release 1.0 native parity contract: سعد الأسرة + رحمات السعد (الدعاء + نور باقٍ).
grep -q 'families/invitations' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'wird/today' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'dua-requests/feed' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'dua-requests/me' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'createDuaRequest' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'prayForDua' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'updateDuaStatus' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'RahmatView' ios/AlSaad/Member/NoorView.swift
grep -q 'DuaView' ios/AlSaad/Rahmat/RahmatView.swift
grep -q 'سحابة الدعاء' ios/AlSaad/Rahmat/DuaView.swift
grep -q 'أضف دعاء' ios/AlSaad/Rahmat/DuaView.swift
grep -q 'دعواتي' ios/AlSaad/Rahmat/DuaView.swift
grep -q 'memorials/feed' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'memorials/photos' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'name=\\"visibility\\"' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'PROTECTED' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'PhotosPicker' ios/AlSaad/LastingLight/LastingLightView.swift
grep -q 'updateMemorial' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'deleteMemorial' ios/AlSaad/Networking/APIClient+ReleaseParity.swift
grep -q 'تعديل البطاقة' ios/AlSaad/LastingLight/LastingLightView.swift
grep -q 'حذف البطاقة' ios/AlSaad/LastingLight/LastingLightView.swift
grep -q 'FamilyView' ios/AlSaad/Member/NoorView.swift
grep -q 'LastingLightView' ios/AlSaad/Rahmat/RahmatView.swift
grep -q 'testFamilyDetailDecodesPrivateMembersAndDailyWird' ios/AlSaadTests/ReleaseParityModelsTests.swift
grep -q 'testMemorialProfileDecodesPrivacySafeFeedContract' ios/AlSaadTests/ReleaseParityModelsTests.swift
if grep -q '\.urlPathAllowed' ios/AlSaad/Networking/APIClient+ReleaseParity.swift; then
  echo "Release parity identifiers must stay inside one encoded path component" >&2
  exit 1
fi

# Release configuration preserves Debug local development and fails closed for archives.
grep -Fq 'ALSaadAPIBaseURL: "$(AL_SAAD_API_BASE_URL_VALUE)"' ios/project.yml
grep -Fq 'AL_SAAD_API_BASE_URL_VALUE: "http://127.0.0.1:3000/api/v1"' ios/project.yml
grep -Fq 'AL_SAAD_API_BASE_URL_VALUE: "AL_SAAD_RELEASE_API_REQUIRED"' ios/project.yml
grep -q 'MARKETING_VERSION: "0.5.0"' ios/project.yml
grep -q 'validatedAPIURL' ios/AlSaad/Infrastructure/AppConfig.swift
grep -q 'components.path == "/api/v1"' ios/AlSaad/Infrastructure/AppConfig.swift
grep -q 'release-signing-gate.sh' ios/project.yml
bash -n ios/scripts/release-signing-gate.sh
bash -n ios/scripts/archive-release.sh
bash ios/scripts/privacy-accessibility-gate.sh

echo "Al-Saad iOS v0.5 + Release 1.0 native parity source, security, routing, refresh rotation, community, family, lasting-light, messaging, prayer, moderation, resilience, privacy, accessibility, and release-configuration gate passed."
