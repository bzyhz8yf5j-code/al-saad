# Al-Saad iOS

Native SwiftUI application for the first iPhone release of Al-Saad.

## Delivered through iOS v0.3.0

- Native SwiftUI app targeting iOS 17 and later with Arabic-first right-to-left presentation.
- Login, TOTP/recovery-code two-factor challenge, Keychain-only access/refresh tokens, and automatic refresh-token rotation.
- Random Keychain-backed device identifier without IDFA or `identifierForVendor` as the account device key.
- Native `قاعة النور` and `محراب السعد` foundations.
- Seven-day prayer schedule download, protected offline cache, live next-prayer countdown, and native local prayer notifications that can fire after the app closes and without network access.
- Earliest 60 prayer notifications retained with stable identifiers to avoid exhausting iOS pending-notification capacity or duplicating reminders.
- Connected prayer-setting editing for city/device location, calculation method, madhab, alert timing, quiet hours, and per-prayer switches.
- Explicit Core Location permission only after the member selects device location and taps the location action.
- Automatic schedule refresh and local-notification rescheduling when the app becomes active again.
- Native `درع السعد` for session/device review, revoke-other-sessions, device trust, and old-device revocation.
- Native profile-avatar selection through PhotosPicker, JPEG conversion, 5 MiB enforcement, privacy-aware rendering, and removal.
- Connected native editing for profile fields, profile visibility, visible-field switches, direct-message/group-invite permissions, language, timezone, personalization, nearby-mosque suggestions, light mode, and content suggestions.
- Connected notification-preference editing for in-app, Push, email, SMS, Quran/memorization/khatmah reminders, security alerts, announcements, marketing messages, and quiet hours.
- Privacy-safe member search that uses the Backend discovery rules and never reconstructs hidden fields on the client.
- Native public-member profiles, block action, and blocked-member management.
- Native direct-message inbox with unread counts, conversation opening, message history, mark-read behavior, and message sending through the existing server-side interaction and rate-limit gates.
- Independent macOS GitHub Actions gate using XcodeGen, an available iPhone Simulator, `xcodebuild`, and XCTest contract tests.

## Generate the Xcode project

Install XcodeGen, then run from the repository root:

```bash
xcodegen generate --spec ios/project.yml
open ios/AlSaad.xcodeproj
```

`AlSaad.xcodeproj` is generated and should not be treated as the source of truth; `ios/project.yml` and the Swift source files are canonical.

## Backend configuration

The development project currently uses:

```text
http://127.0.0.1:3000/api/v1
```

through the `ALSaadAPIBaseURL` Info.plist value generated from `project.yml`.

Before TestFlight or App Store distribution:

- Replace this with the production HTTPS API origin.
- Remove development-only transport exceptions that are no longer required.
- Verify certificate and reverse-proxy configuration.
- Review production bundle identifier and Apple Developer signing team.

## Prayer location boundary

- Location is never requested at app launch.
- The member can keep using a manually selected city without location permission.
- Device location is requested only from the prayer-settings screen after an explicit tap.
- Selected coordinates are sent to the Backend only when device-location mode is saved.
- The offline prayer cache contains calculated prayer times and does not copy exact coordinates into its file.

## Notification boundary

Prayer reminders are local notifications in this milestone, not remote Push. They are scheduled on the iPhone from the downloaded prayer schedule and therefore do not need internet access at firing time.

The current notification sound is the iOS default sound. The `ADHAN` preference from the Backend is not mapped to a bundled adhan recording until an approved audio asset and usage rights are supplied and reviewed.

Remote APNs registration remains pending until Apple signing, production entitlements, and production push credentials are available.

## Account, discovery, and privacy boundary

- Authentication tokens are never written to `UserDefaults` or plain files.
- Profile images are loaded through the privacy-aware member-avatar API using the authenticated session.
- PhotosPicker is used instead of broad photo-library enumeration.
- Uploaded images are converted to JPEG and rejected if they remain above 5 MiB.
- Member search consumes only privacy-filtered Backend results; hidden full name, country, and city fields are not recreated from local data.
- Blocking is enforced by the Backend. The iOS client does not treat hiding a row as a security control.
- Existing conversation history may remain readable after a block, while the Backend decides whether new sending is permitted.
- Message bodies are sent only to the messaging endpoint and are not copied into native security logging.
- The current session remains protected from the revoke-other-sessions action.
- The current device is not offered as a one-tap revoke target in the native security screen.
- Device registration uses a random locally generated identifier stored in Keychain.
- The app does not use IDFA and does not use `identifierForVendor` as the Al-Saad device registration key.

## Messaging boundary

Direct messages are persisted in the existing Backend and respect server-side blocking, member preferences, and rate limits. iOS v0.3 refreshes conversations when the inbox/chat is opened or manually refreshed. It does not claim real-time socket delivery yet.

Real-time WebSocket delivery, typing indicators, delivery receipts beyond the current Backend contract, and APNs message notifications remain separate reviewed milestones.

## Next iOS gate

After `iOS Application Check` for v0.3.0 is green:

- Add native notification inbox/read/archive actions.
- Add group invitation and private-group screens over the existing Backend group APIs.
- Add native report/abuse entry points from member profiles, messages, and groups.
- Add real-time messaging only after an authenticated socket lifecycle and reconnect policy are reviewed.
- Add APNs registration only after Apple signing and production push credentials are available.
- Prepare TestFlight configuration only after the production HTTPS API and Apple Developer signing details are available.
