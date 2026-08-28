# Al-Saad iOS

Native SwiftUI application for the first iPhone release of Al-Saad.

## Delivered through iOS v0.5.0

- Arabic-first SwiftUI app targeting iOS 17+.
- Authentication, 2FA, Keychain-only tokens, refresh rotation and random Keychain-backed device identity.
- قاعة النور، محراب السعد، prayer schedule/cache and local prayer notifications.
- درع السعد، profile/privacy/device/session controls.
- Member discovery, blocking, messaging, notifications, groups, reports and moderation history.
- **سعد الأسرة** Native with private spaces, invitations, members, daily wird, idempotent completion and reminder settings.
- **نور باقٍ** Native with active feed, owner cards, optional `PROTECTED` image, idempotent Fatiha and owner hide/reactivate.
- Independent iOS Application Check with native source gate, XcodeGen, iPhone Simulator and XCTest.

## Release 1.0 native parity candidate

Native parity for **سعد الأسرة** and **نور باقٍ** is implemented, verified and merged. The product is still a release candidate; `MARKETING_VERSION` intentionally remains `0.5.0` until the formal release decision.

## Development API

Debug uses:

```text
http://127.0.0.1:3000/api/v1
```

The generated Info.plist now reads `ALSaadAPIBaseURL` from `$(AL_SAAD_API_BASE_URL_VALUE)`. The localhost value exists only in Debug configuration. Release uses a fail-closed marker and cannot pass the Release pre-build gate until a public HTTPS API is supplied.

At runtime `AppConfig` accepts:

- public `https://.../api/v1`, or
- loopback HTTP only for local development.

Credentials, query/fragment, wrong API paths and arbitrary non-HTTPS production URLs are rejected.

## Release archive gate

Do not commit an Apple Team ID, certificate, provisioning profile or Production API credential.

On a Mac with Xcode/XcodeGen and the authorized Apple Developer account:

```bash
export AL_SAAD_IOS_API_URL="https://api.your-production-domain.example/api/v1"
export AL_SAAD_APPLE_TEAM_ID="XXXXXXXXXX"
bash ios/scripts/release-signing-gate.sh
bash ios/scripts/archive-release.sh
```

Use the real production domain; the example above is intentionally rejected by the gate until replaced.

`release-signing-gate.sh` requires:

- HTTPS public API exactly at `/api/v1`.
- no localhost/private/example/test/invalid host.
- Apple Team ID format.
- bundle identifier `org.alsaad.app`.

`archive-release.sh` generates the Xcode project and creates a Release `.xcarchive` against `generic/platform=iOS`. It does **not** export an IPA, upload to TestFlight, change the app version, or publish to the App Store.

## Generate the development Xcode project

```bash
xcodegen generate --spec ios/project.yml
open ios/AlSaad.xcodeproj
```

`AlSaad.xcodeproj` is generated; `ios/project.yml` and Swift sources are canonical.

## Privacy and security boundaries

- Tokens are not written to UserDefaults/plain files.
- Device identity does not use IDFA or `identifierForVendor`.
- Location permission is explicit and manual city mode remains available.
- Blocking, messaging, invitations, moderation, ownership and rate limits remain Backend-enforced.
- Family details are restricted to accepted members.
- Memorial images remain protected and are loaded via authenticated privacy-aware routes.
- Fatiha/family-wird idempotency remains server-side.
- Release API configuration is fail-closed and does not silently inherit localhost.

## Notification and messaging boundary

Prayer reminders are local notifications in this milestone. Remote APNs remains pending until production Apple signing, entitlements, push credentials and real-device delivery testing exist.

Messaging is persisted and privacy-aware but does not claim real-time WebSocket delivery yet.

## Remaining iPhone release operations

- Real production HTTPS API must exist and pass Production Live Smoke.
- Apple Developer signing must be configured outside Git.
- Create and inspect a signed archive with the scripts above.
- Complete TestFlight/App Store Connect metadata/review settings if iPhone ships with 1.0.
- Keep `MARKETING_VERSION` at `0.5.0` until the formal 1.0 release decision.
