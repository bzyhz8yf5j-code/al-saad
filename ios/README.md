# Al-Saad iOS

Native SwiftUI application for the first iPhone release of Al-Saad.

## Delivered through iOS v0.5.0

- Arabic-first SwiftUI app targeting iOS 17+.
- Authentication, Keychain-only session secrets, privacy controls, messaging, notifications and moderation flows.
- **سعد الأسرة** Native with private family spaces and daily wird flows.
- **رحمات السعد** Native gateway with unified الدعاء (سحابة الدعاء / أضف دعاء / دعواتي) and **نور باقٍ** with owner edit/delete, privacy-aware memorial feed and optional `PROTECTED` media.
- Quran, prayer, qibla, nearby mosques, community, messages and personal impact are available in the native release candidate.

## Release 1.0 native parity candidate

Native parity for the approved first-release areas is implemented. The repository remains a release candidate until external Apple signing/TestFlight and the formal launch decision are closed.

## Release candidate status

- Production API boundary is fail-closed: Release requires public HTTPS exactly at `/api/v1`.
- Keychain-only auth secrets, privacy manifest, accessibility preferences and local prayer notifications are implemented.
- `MARKETING_VERSION` intentionally remains `0.5.0` until the formal 1.0 decision; candidate build number is `6`.

## Development

Debug API:

```text
http://127.0.0.1:3000/api/v1
```

Generate the project:

```bash
xcodegen generate --spec ios/project.yml
open ios/AlSaad.xcodeproj
```

## Signed archive and App Store export

Apple credentials remain outside Git. On an authorized Mac:

```bash
export AL_SAAD_IOS_API_URL="https://YOUR_REAL_API_HOST/api/v1"
export AL_SAAD_APPLE_TEAM_ID="XXXXXXXXXX"
bash ios/scripts/release-signing-gate.sh
bash ios/scripts/archive-release.sh
bash ios/scripts/export-app-store-ipa.sh
```

The release path now performs four distinct checks:

1. `release-signing-gate.sh` validates API/team/bundle inputs.
2. `testflight-readiness-gate.sh` validates source metadata, privacy and the 1.0 channel boundary.
3. `archive-release.sh` creates the signed `.xcarchive` and immediately runs `verify-release-archive.sh`.
4. `export-app-store-ipa.sh` can export an App Store Connect IPA locally; it never uploads automatically.

`verify-release-archive.sh` confirms bundle ID, Arabic app name, version/build, Production API, privacy manifest, code signature and absence of APNs entitlement while APNs is deferred.

## App Store handoff

Prepared source files:

- `ios/release/AppStoreMetadata/ar-SA.md`
- `ios/release/APP_STORE_CONNECT_HANDOFF.md`
- `ios/release/APP_STORE_PRIVACY_HANDOFF.md`
- `ios/release/TESTFLIGHT_DEVICE_SMOKE.md`

Public URLs:

- Support: `https://alsaad.app/support`
- Privacy: `https://alsaad.app/privacy`
- Marketing: `https://alsaad.app`

## 1.0 channel boundary

To reduce external launch blockers, **Remote APNs and SMS OTP are deferred for 1.0**. This does not remove local prayer notifications or phone + password login. No Push Notifications entitlement should be added to this candidate unless the launch decision is deliberately reopened and real-device delivery is tested.

## Remaining external iPhone operations

- Apple Developer/App Store Connect access and Team ID.
- Signed archive on an authorized Mac.
- App Store Connect upload/processing.
- TestFlight device smoke.
- App Store screenshots, age rating, reviewer contact/settings and Apple review.
- Final version bump to `1.0.0` only when the repository launch decision becomes APPROVED.
