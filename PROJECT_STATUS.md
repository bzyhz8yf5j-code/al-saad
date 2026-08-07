# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v2.4

---

## Development Status

| Module | Status |
|---------|--------|
| Database | 🔄 DB-1.0 baseline through DB-1.7 prayer settings, schedule cache, and alert idempotency active |
| Backend API | 🔄 Safe affected-member moderation decisions and appeal discovery v1.13.0 active over the green v1.12.0 foundation |
| Web | ✅ Live prayer countdown, reconnect refresh, browser-device registration, and notification onboarding v0.5.0 green |
| iOS | 🔄 Moderation history/appeals and safe notification action routing v0.5.0 active |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Independent Backend, Database, Web, and native iOS gates active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Native Moderation History and Safe Notification Routing — let members see their submitted reports, privacy-safe moderation decisions affecting their account, appeal eligibility/deadlines and appeal history without reviewer internals; route notification taps only to explicitly allowlisted Al-Saad destinations; define the security/reconnect contract required before real-time messaging is enabled.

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
- Affected-member moderation decision APIs must never expose reporter identity, reviewer identity, evidence, reversal snapshots, assignment metadata, or internal moderator notes.
- Appeal eligibility displayed by clients is informational only; the Backend must revalidate subject ownership, decision state, deadline, overturn state, and existing appeal state.
- مواقيت ومنبّه الصلاة داخل محراب السعد متطلب إلزامي في النسخة الأولى ولا يجوز نقله إلى خارطة التوسعة.
- Prayer calculations must declare their library version, method, coordinates, and timezone.
- The default Iraq calculation setting is reviewable and must not be presented as a religious ruling.
- The same user/date/prayer/alert-kind combination must never be delivered twice.
- A browser page must not claim guaranteed closed-app alerts; native iOS local notifications or a reviewed Service Worker/Web Push stack are required.
- iOS access and refresh tokens must live only in Keychain and must never be written to UserDefaults or plain files.
- iOS device registration must use a random app-generated identifier stored in Keychain; IDFA and `identifierForVendor` are not account-device identifiers.
- iOS prayer schedule cache may contain calculated prayer times only and must not contain authentication secrets or exact location coordinates.
- iOS location permission must never be requested at launch; it is requested only after explicit member action from prayer settings.
- Manual city mode must remain usable without Core Location permission.
- Native prayer notifications must use stable identifiers and retain at most the earliest 60 prayer requests so the operating-system pending-notification limit is not exhausted.
- Returning the iOS app to the foreground must refresh prayer data and reschedule local alerts when a signed-in session is active.
- Native profile-image selection must use PhotosPicker rather than broad photo-library enumeration.
- Native avatar bytes must be loaded through the authenticated privacy-aware avatar route and uploads must remain within the Backend 5 MiB boundary.
- Revoke-other-sessions must preserve the current iPhone session, and the native device screen must not offer accidental one-tap revocation of the current device.
- Native member search must consume Backend-filtered discovery results and must never infer hidden name/country/city fields from local data.
- Native member-profile actions must honor Backend `canDirectMessage` and block enforcement; UI visibility alone is never authorization.
- Native block/unblock actions must use the persisted `users/me/blocks` API so the restriction applies across Web and iOS.
- Native direct messages must use the existing persisted conversation APIs and inherit server-side rate limits and interaction checks.
- Native notification-center actions must use persisted Backend notification state; local row state is not the source of truth.
- Native notification action routing must accept only explicit relative Al-Saad paths; external origins, protocol-relative links, traversal paths, and unknown destinations must not be opened.
- Native group creation, invitation acceptance/decline, and member invites must use the existing Backend group APIs and inherit owner/moderator permission, blocking, preference, expiry, and rate-limit rules.
- Native abuse reports must use only Backend-approved report reasons and must not expose reviewer evidence, notes, assignments, or reversal snapshots.
- A native direct-message report action must only be offered for a received, non-deleted message; Backend authorization remains authoritative.
- Duplicate-report detection must remain server-side and the iOS client must display the returned duplicate state rather than create a second local report.
- iOS v0.5 does not claim real-time socket delivery; conversation updates occur on open/manual refresh until an authenticated socket lifecycle is implemented and reviewed.
- Future WebSocket authentication must never put access or refresh tokens in URL/query parameters, must stop on revoked sessions, and must use bounded reconnect/resume semantics.
- APNs remote Push must not be enabled until production signing, entitlements, and push credentials are available.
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
- Backend API v1.12.0 build, prayer calculation, schedule cache, alert dispatch, discovery, messaging, groups, notifications, and moderation foundation passed.
- Web v0.5.0 session security, live prayer countdown, reconnect refresh, browser-device registration, and permission onboarding passed.
- iOS v0.1.0 native authentication, Keychain rotation, Mihrab schedule sync, offline cache, prayer countdown, and local-notification foundation passed.
- iOS v0.2.0 connected prayer settings, explicit location, foreground rescheduling, Saad Shield, session/device management, and avatar lifecycle passed.
- iOS v0.3.0 profile/privacy/experience/notification settings, member discovery, public profiles, block/unblock, and persisted direct messaging passed.
- iOS v0.4.0 notification center, community groups/invitations, and member/message/group reporting passed.
- Multi-channel in-app, email, SMS, and push delivery foundation passed.

---

## Active Delivery

- Run Backend v1.13.0 through TypeScript/build and the moderation assignment/appeal/reversal/risk smoke test with the new `GET /reports/decisions/me` assertions.
- Verify the affected-member decision response exposes appeal deadline/eligibility but never reporter/reviewer/internal evidence fields.
- Run iOS v0.5.0 through the expanded source-security gate, XcodeGen generation, iPhone Simulator build, and XCTest.
- Verify native report history, decision history, appeal submission/history/withdrawal, and outcome notes decode through member-safe contracts.
- Verify notification action routing accepts only allowlisted internal member/group/community/moderation/messages/Mihrab paths and rejects external/traversal/unknown paths.
- Keep real-time messaging disabled while the authenticated socket gateway protocol and reconnect/resume tests remain unimplemented.
- Complete or confirm the latest DB-1.7 recovery workflow independently if it is still pending.

---

## Next Gate

After Backend v1.13.0 and `iOS Application Check` for v0.5.0 are green, add a privacy-safe Backend list for outgoing pending group invitations and native cancellation UI for owners/moderators. Then design and implement an authenticated Backend real-time messaging gateway with explicit protocol version, access-token handshake, session revocation, block enforcement, rate limits, reconnect/backoff, resume cursor, and duplicate-event tests before enabling native WebSocket consumption. APNs remote notifications and TestFlight preparation remain blocked until the production HTTPS API, Apple Developer signing, entitlements, and push credentials are available. The canonical Quran read-only milestone remains blocked until an approved versioned dataset and expected integrity hashes are supplied.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-07
