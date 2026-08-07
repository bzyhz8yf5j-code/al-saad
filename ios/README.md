# Al-Saad iOS

Native SwiftUI application for the first iPhone release of Al-Saad.

## Delivered through iOS v0.2.0

- Native SwiftUI app targeting iOS 17 and later.
- Arabic-first right-to-left member experience.
- Login against the existing Al-Saad Backend API.
- TOTP / recovery-code two-factor challenge support.
- Access and refresh tokens stored only in iOS Keychain.
- Automatic refresh-token rotation after an expired access token.
- Invalid refresh state clears authentication secrets.
- Random Keychain-backed device identifier; no IDFA or `identifierForVendor` is used as the account device key.
- Current iPhone registration attached to the persisted Backend session.
- Native `قاعة النور` and `محراب السعد` foundations.
- Seven-day prayer schedule download with protected on-device cache.
- Live next-prayer countdown while the app is open.
- Native local prayer notifications scheduled by iOS so they can fire after the app closes and without network access.
- Earliest 60 prayer notifications retained to stay below the iOS pending-notification ceiling and leave capacity for other alerts.
- Stable prayer notification identifiers prevent duplicate scheduling during refresh.
- Connected native prayer-settings editing for city/device location, calculation method, madhab, alert timing, quiet hours, and per-prayer switches.
- Explicit Core Location permission only after the member selects device location and taps the location button.
- Automatic schedule refresh and local-notification rescheduling when the app becomes active again.
- Native `درع السعد` screen for session/device review, revoke-other-sessions, device trust, and old-device revocation.
- Native profile-avatar selection through PhotosPicker, JPEG conversion, 5 MiB enforcement, upload, rendering, and removal.
- Independent macOS GitHub Actions gate using XcodeGen, an available iPhone Simulator, `xcodebuild`, and XCTest.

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
- The selected coordinates are sent to the Backend only when device-location mode is saved.
- The offline prayer cache contains calculated prayer times and does not copy exact coordinates into its file.

## Notification boundary

Prayer reminders are local notifications in this milestone, not remote Push. They are scheduled on the iPhone from the downloaded prayer schedule and therefore do not need internet access at firing time.

The current notification sound is the iOS default sound. The `ADHAN` preference from the Backend is not mapped to a bundled adhan recording until an approved audio asset and usage rights are supplied and reviewed.

## Account and privacy boundary

- Authentication tokens are never written to `UserDefaults` or plain files.
- Profile images are loaded through the privacy-aware member-avatar API using the authenticated session.
- PhotosPicker is used instead of broad photo-library enumeration.
- Uploaded images are converted to JPEG and rejected if they remain above 5 MiB.
- The current session remains protected from the revoke-other-sessions action.
- The current device is not offered as a one-tap revoke target in the first native security screen.
- Device registration uses a random locally generated identifier stored in Keychain.
- The app does not use IDFA and does not use `identifierForVendor` as the Al-Saad device registration key.

## Next iOS gate

After `iOS Application Check` for v0.2.0 is green:

- Add native profile, privacy, experience, and notification-preference editing beyond the avatar.
- Add native member search, public profiles, blocking, and direct-message entry points.
- Add APNs remote-push registration only after Apple signing and production push credentials are available.
- Prepare TestFlight configuration only after the production API and Apple signing details are available.
