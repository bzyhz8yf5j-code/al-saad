# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v2.0

---

## Development Status

| Module | Status |
|---------|--------|
| Database | 🔄 DB-1.0 baseline through DB-1.7 prayer settings, schedule cache, and alert idempotency active |
| Backend API | ✅ Prayer calculation, persisted settings, schedule cache, and alert worker v1.12.0 green |
| Web | ✅ Live prayer countdown, reconnect refresh, browser-device registration, and notification onboarding v0.5.0 green |
| iOS | 🔄 Native authentication, Keychain session rotation, Mihrab sync, offline cache, and local prayer notifications v0.1.0 active |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Independent Backend, Database, Web, and native iOS gates active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Native iPhone Foundation — SwiftUI Arabic shell, secure Keychain authentication, two-factor login, automatic refresh-token rotation, random device registration, Mihrab synchronization, protected offline schedule cache, and native local prayer-notification scheduling

---

## Progress Rules

- Every file is version controlled.
- Every database table and incremental field set has documentation.
- Historical migrations are immutable; new database changes use incremental migrations.
- Documentation is updated before implementation is declared complete.
- Main branch must remain green before advancing milestones.
- DB-2.0 models must not enter the DB-1.0 baseline migration.
- Backup archives and credentials must never be committed to Git.
- Protected API routes must validate both the JWT and its active persisted session.
- Internal worker routes require a separate high-entropy worker secret.
- OTP values, TOTP secrets, recovery codes, device fingerprints, push tokens, object keys, provider secrets, access tokens, and refresh tokens must never be exposed in browser application code.
- Web authentication tokens must use server-set HttpOnly cookies and must not be stored in localStorage or sessionStorage.
- Refresh-token rotation must occur only on the server and invalid rotation must clear both Web authentication cookies.
- State-changing Web routes must validate the request origin; signed CSRF tokens are required for migrated clients.
- Backend response envelopes must be unwrapped before server-rendered Web pages consume member data.
- Account, prayer, avatar, device, and session writes must pass through same-origin authenticated Web server routes.
- Local Web storage may hold only non-secret calculated prayer schedules and a random browser-device identifier.
- Browser-device registration must be explicit and must not use hidden hardware or behavioral fingerprinting.
- Notification permission must be requested only after an explicit member action.
- Browser notification permission must not be represented as an active remote Push subscription.
- Placeholder or fabricated Push tokens must never be sent to the Backend.
- Device coordinates require explicit consent and must not be copied into audit values or browser schedule caches.
- Contact information and hidden profile fields must never be exposed through member-profile rendering or search.
- Profile avatars must be owned by the profile user and served only through privacy-aware routes.
- Direct-message and group-invitation modules must enforce `MemberInteractionsService`; client-side hiding is not security enforcement.
- A block in either direction must disable discovery, profile access, avatars, new direct messages, and group invitations.
- Existing direct-message history may remain readable after a block, but no new message may be persisted.
- Message body content must never be copied into security audit logs.
- Group invitations may only be created or cancelled by an owner or moderator.
- Moderation evidence and reversal snapshots are restricted to authorized reviewers.
- Finalized reports and finalized appeals are immutable.
- An assigned report cannot be resolved by another reviewer.
- Reversal restores only the captured prior state; revoked sessions are never reactivated.
- Overturned actions must be removed from repeated-offender scoring.
- Message, invitation, and report rate limits must be enforced server-side.
- مواقيت ومنبّه الصلاة داخل محراب السعد متطلب إلزامي في النسخة الأولى ولا يجوز نقله إلى خارطة التوسعة.
- Prayer calculations must declare their library version, method, coordinates, and timezone.
- The default Iraq calculation setting is reviewable and must not be presented as a religious ruling.
- The same user/date/prayer/alert-kind combination must never be delivered twice.
- A browser page must not claim guaranteed closed-app alerts; native iOS local notifications or a reviewed Service Worker/Web Push stack are required.
- iOS access and refresh tokens must live only in Keychain and must never be written to UserDefaults or plain files.
- iOS device registration must use a random app-generated identifier stored in Keychain; IDFA and `identifierForVendor` are not account-device identifiers.
- iOS prayer schedule cache may contain calculated prayer times only and must not contain authentication secrets or exact location coordinates.
- Native prayer notifications must use stable identifiers and retain at most the earliest 60 prayer requests so the operating-system pending-notification limit is not exhausted.
- Bundled adhan audio must not be enabled until an approved recording and usage rights are supplied and reviewed.
- TestFlight and production iOS builds must use the production HTTPS API origin and reviewed Apple signing settings.

---

## Locked First-Release Requirements

- **مواقيت ومنبّه الصلاة في محراب السعد** — معتمد للنسخة الأولى، ويشمل تحديد الموقع أو المدينة، الصلاة القادمة، التنبيه الفردي لكل صلاة، خيارات قبل الأذان وعند الوقت، إعداد طريقة الحساب، والعمل مع ضعف الإنترنت ووضع السعد الخفيف.
- المرجع التفصيلي: `docs/requirements/FIRST_RELEASE_PRAYER_TIMES.md`.

---

## Last Completed Gates

- DB-1.0 baseline migration, seed idempotency, backup, and restore passed.
- DB-1.1 through DB-1.6 incremental integrity and recovery gates passed.
- Backend API v1.12.0 build, prayer calculation, schedule cache, alert dispatch, and duplicate prevention passed.
- Web v0.5.0 session security, live prayer countdown, reconnect refresh, browser-device registration, and permission onboarding passed.
- Multi-channel in-app, email, SMS, and push delivery foundation passed.

---

## Active Delivery

- Generate the native Xcode project from `ios/project.yml` using XcodeGen.
- Build the SwiftUI application on a GitHub-hosted macOS runner.
- Run XCTest against the real prayer-schedule response contract.
- Verify login, two-factor challenge handling, Keychain token storage, refresh rotation, and current-device registration compile under Swift 6.
- Verify the seven-day schedule cache is protected on device and remains readable without network access.
- Verify local prayer notification identifiers, ordering, and the 60-request scheduling ceiling.
- Complete or confirm the latest DB-1.7 recovery workflow independently if it is still pending.

---

## Next Gate

After `iOS Application Check` is green, add native connected prayer-setting editing and explicit location permission, reschedule local reminders on foreground/settings changes, then add native session/device management and profile/avatar editing. TestFlight preparation remains blocked until the production HTTPS API origin and Apple Developer signing details are available. Installable PWA and real Web Push remain a separate reviewed gate. The canonical Quran read-only milestone remains blocked until an approved versioned dataset and expected integrity hashes are supplied.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-07
