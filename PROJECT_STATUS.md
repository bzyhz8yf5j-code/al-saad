# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v1.8

---

## Development Status

| Module | Status |
|---------|--------|
| Database | 🔄 DB-1.0 baseline through DB-1.7 prayer settings, schedule cache, and alert idempotency active |
| Backend API | ✅ Prayer calculation, persisted settings, schedule cache, and alert worker v1.12.0 green |
| Web | 🔄 Automatic session refresh, CSRF protection, avatar management, and device/session screens v0.4.0 active |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Independent Backend, Database, and Web security gates active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Secure Web Account Management — refresh-token rotation, signed CSRF protection, privacy-aware avatar lifecycle, and member-controlled device and session revocation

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
- Refresh-token rotation must occur only on the server and invalid rotation must clear both authentication cookies.
- State-changing Web routes must validate the request origin; signed CSRF tokens are required for migrated clients.
- Backend response envelopes must be unwrapped before server-rendered Web pages consume member data.
- Account, prayer, avatar, device, and session writes must pass through same-origin authenticated server routes.
- Local storage may hold only non-secret calculated prayer schedules; persisted settings remain server-side.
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

---

## Locked First-Release Requirements

- **مواقيت ومنبّه الصلاة في محراب السعد** — معتمد للنسخة الأولى، ويشمل تحديد الموقع أو المدينة، الصلاة القادمة، التنبيه الفردي لكل صلاة، خيارات قبل الأذان وعند الوقت، إعداد طريقة الحساب، والعمل مع ضعف الإنترنت ووضع السعد الخفيف.
- المرجع التفصيلي: `docs/requirements/FIRST_RELEASE_PRAYER_TIMES.md`.

---

## Last Completed Gates

- DB-1.0 baseline migration, seed idempotency, backup, and restore passed.
- DB-1.1 through DB-1.6 incremental integrity and recovery gates passed.
- Backend API v1.12.0 build, prayer calculation, schedule cache, alert dispatch, and duplicate prevention passed.
- Web v0.3.0 persisted Mihrab, calculated prayer schedule, and authentication response handling passed.
- Multi-channel in-app, email, SMS, and push notification delivery passed.

---

## Active Delivery

- Run Web v0.4.0 through the session/CSRF security gate, ESLint, strict TypeScript, and production Next.js build.
- Verify protected-page refresh rotation and authenticated API retry after `401`.
- Verify avatar upload, replacement, rendering, and removal.
- Verify session revocation, revoke-other-sessions, device trust, and device revocation from the Web UI.
- Complete the still-running DB-1.7 recovery workflow if it has not finished yet.

---

## Next Gate

After Web v0.4.0 and DB-1.7 are green, add live prayer countdown and reconnection refresh, explicit browser-device registration and push-permission onboarding, then begin the native iOS application foundation with local prayer-notification scheduling. The canonical Quran read-only milestone remains blocked until an approved versioned dataset and expected integrity hashes are supplied.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-07
