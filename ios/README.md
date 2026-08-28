# Al-Saad iOS

Native SwiftUI application for the first iPhone release of Al-Saad.

## Delivered through iOS v0.5.0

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
- Native profile-avatar lifecycle through PhotosPicker with JPEG conversion, 5 MiB enforcement, privacy-aware rendering, and removal.
- Connected native editing for profile fields, privacy, language, timezone, personalization, nearby-mosque suggestions, light mode, content suggestions, and notification preferences.
- Privacy-safe member search, public member profiles, block/unblock management, direct-message inbox, unread counts, conversation history, mark-read behavior, and sending through the existing Backend gates.
- Native `مركز إشعارات السعد` for listing in-app notifications, unread state, mark-read, mark-all-read, and archive actions.
- Notification taps route only through an internal allowlist for supported Al-Saad member, group, moderation, messaging, and Mihrab destinations; external/unknown paths are never opened by the native router.
- Native `مجتمع السعد` combining privacy-safe member discovery with private member groups.
- Native group creation, group detail/member list, incoming invitations, accept/decline actions, and owner/moderator member invitations through the existing group permission and rate-limit gates.
- Native abuse-report entry points for a member, a received direct message, or a group using only the Backend-approved report reasons.
- Native moderation history for reports submitted by the member, privacy-safe decisions affecting the member, appeal eligibility/deadlines, appeal submission, appeal history, outcome notes, and withdrawal of open appeals.
- Affected-member moderation decisions never expose reporter identity, reviewer identity, moderation evidence, reversal snapshots, or internal moderator notes.
- Duplicate-report and appeal eligibility enforcement remain server-side; iOS never treats a displayed button as authorization.
- Independent macOS GitHub Actions gate using XcodeGen, an available iPhone Simulator, `xcodebuild`, XCTest contract tests, and an iOS source security gate.

## Release 1.0 native parity candidate

`feat/ios-1-0-parity` extends the native app with the two remaining 0.5 product experiences required for first-release Web/iPhone parity. This source is a **candidate**, not a released iOS version; `MARKETING_VERSION` intentionally remains `0.5.0` until the complete gate can execute again.

### سعد الأسرة

- List private family spaces and incoming invitations.
- Create a family space under the Backend owner/member limits.
- Accept or decline invitations.
- Show accepted members and each member's daily-wird completion state.
- Let the owner use the existing privacy-filtered member search and send a family invitation; blocking and invitation preferences remain Backend-enforced.
- Let the owner set/update today's shared wird and let each accepted member record completion idempotently.
- Let the owner enable/disable the shared reminder using the Backend `HH:mm` contract.

### نور باقٍ

- Show the active memorial feed and the signed-in member's own memorial cards.
- Create a memorial with the approved name/date/relationship/city/biography limits.
- Select an optional image with `PhotosPicker`, convert it to JPEG, enforce the 5 MiB client boundary, and upload it as `PROTECTED` multipart media.
- Load memorial images only through the authenticated Lasting Light photo endpoint, which permits an active memorial or the memorial owner.
- Record Al-Fatiha reads through the idempotent Backend endpoint.
- Let only the memorial owner hide or re-activate their card.

Both experiences live inside `مجتمع السعد` rather than creating extra top-level tabs, preserving the five-tab iPhone navigation foundation.

## Generate the Xcode project

Install XcodeGen, then run from the repository root:

```bash
xcodegen generate --spec ios/project.yml
open ios/AlSaad.xcodeproj
```

`AlSaad.xcodeproj` is generated and should not be treated as the source of truth; `ios/project.yml` and the Swift source files are canonical.

## Backend configuration

Development currently uses:

```text
http://127.0.0.1:3000/api/v1
```

through the `ALSaadAPIBaseURL` value generated from `ios/project.yml`.

Before TestFlight or App Store distribution:

- Replace the development API origin with the production HTTPS API origin.
- Remove development-only transport exceptions that are no longer required.
- Verify TLS, reverse-proxy configuration, bundle identifier, and Apple Developer signing team.

## Privacy and security boundaries

- Authentication tokens are never written to `UserDefaults` or plain files.
- Device registration uses a random identifier stored in Keychain; IDFA and `identifierForVendor` are not used as Al-Saad account-device identifiers.
- Location is never requested at app launch; manual city mode remains available without Core Location permission.
- Exact device coordinates are sent only when the member explicitly saves device-location prayer mode and are not copied into the offline prayer cache.
- Profile images are loaded through the authenticated privacy-aware avatar route.
- Member search consumes only privacy-filtered Backend results; hidden fields are not reconstructed by iOS.
- Blocking, messaging permission, group/family invitation permission, rate limits, report duplicate prevention, and appeal eligibility are server-side controls. Client-side hiding is not treated as enforcement.
- Family details are loaded only through the accepted-member API; owner-only invitation/wird/reminder actions remain authorized by Backend.
- Memorial images are uploaded as protected media and read through the Lasting Light privacy-aware endpoint; no public image URL is manufactured by iOS.
- Fatiha and family-wird completion idempotency remain server-side and the native client refreshes persisted state after mutation.
- A message report action is exposed only for a received, non-deleted message in the native chat UI; the Backend remains the final authorization boundary.
- Group invitations are sent only through the existing owner/moderator endpoint and remain subject to blocking and invite preferences.
- Report details warn members not to include unnecessary sensitive information.
- Member moderation decision/history APIs do not expose reporter/reviewer internals or moderation evidence.

## Notification boundary

Prayer reminders are local notifications in this milestone, not remote APNs Push. They are scheduled on the iPhone from the downloaded prayer schedule and therefore do not need internet access at firing time.

`مركز إشعارات السعد` reads persisted in-app notifications from the Backend. Tapping a notification may navigate only to an explicitly allowlisted internal Al-Saad destination. `http://`, `https://`, protocol-relative, traversal, and unknown routes are rejected by the native router.

Remote APNs registration remains pending until Apple signing, production entitlements, and production push credentials are available.

The current prayer notification sound is the iOS default sound. The `ADHAN` preference is not mapped to bundled audio until an approved recording and usage rights are supplied and reviewed.

## Messaging boundary

Direct messages are persisted in the existing Backend and respect server-side blocking, member preferences, moderation rate limits, and audit rules. iOS v0.5 refreshes conversations when the inbox/chat is opened or manually refreshed. It does not claim real-time socket delivery yet.

The required authentication, reconnect, resume-cursor, deduplication, privacy, and background limits for future real-time delivery are documented in `REALTIME_MESSAGING_BOUNDARY_V0.5.md`. No socket connection is enabled until the Backend exposes a reviewed authenticated gateway contract.

## Next iOS gate

The prior v0.5 iPhone gate passed on PR #27, including XcodeGen, Simulator selection and XCTest. The current parity candidate must now pass the same `iOS Application Check` after GitHub Actions resumes allocating runners; a run that fails before `Checkout` is not treated as a product test result.

After the parity gate is green:

- Keep `MARKETING_VERSION` at `0.5.0` until the formal 1.0 release decision is recorded.
- Add owner/moderator outgoing group-invitation listing and cancellation once the Backend exposes a privacy-safe member endpoint for pending outgoing invitations.
- Design and implement the authenticated Backend real-time messaging gateway only after the socket protocol, resume cursor, token expiry, session revocation, blocking, and rate-limit tests are approved.
- Add native real-time message consumption only after that Backend gateway is green.
- Add APNs registration only after production Apple signing and push credentials are available.
- Prepare TestFlight only after the production HTTPS API and Apple Developer signing details are available.
