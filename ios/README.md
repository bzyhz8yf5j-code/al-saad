# Al-Saad iOS

Native SwiftUI foundation for the first iPhone release of Al-Saad.

## Delivered in iOS v0.1.0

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
- Earliest 60 prayer notifications are retained to stay below the iOS pending-notification ceiling and leave capacity for other application alerts.
- Stable prayer notification identifiers prevent duplicate scheduling during refresh.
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
- Remove any development-only transport exceptions that are no longer required.
- Verify certificate and reverse-proxy configuration.
- Review production bundle identifier and Apple Developer signing team.

## Notification boundary

Prayer reminders in this milestone are **local notifications**, not remote Push. They are scheduled on the iPhone from the downloaded prayer schedule and therefore do not need internet access at firing time.

The current notification sound is the iOS default sound. The `ADHAN` preference from the Backend is not mapped to a bundled adhan recording until an approved audio asset and usage rights are supplied and reviewed.

## Data and privacy boundary

- Authentication tokens are never written to `UserDefaults` or plain files.
- The offline prayer cache contains calculated times only; it contains no access token, refresh token, password, OTP, device fingerprint secret, or exact location coordinates.
- Device registration uses a random locally generated identifier stored in Keychain.
- The app does not use IDFA and does not use `identifierForVendor` as the Al-Saad device registration key.

## Next iOS gate

After `iOS Application Check` is green:

- Add connected prayer-setting editing and explicit location permission flow.
- Refresh/reschedule local notifications on foreground transitions and significant setting changes.
- Add native session/device management screens.
- Add secure profile/avatar editing.
- Prepare TestFlight configuration only after the production API and Apple signing details are available.
