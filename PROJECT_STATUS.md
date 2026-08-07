# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v1.7

---

## Development Status

| Module | Status |
|---------|--------|
| Database | 🔄 DB-1.0 baseline through DB-1.7 prayer settings, schedule cache, and alert idempotency active |
| Backend API | 🔄 Prayer calculation, persisted settings, schedule cache, and alert worker v1.12.0 active |
| Web | 🔄 Persisted Mihrab settings and calculated prayer schedule v0.3.0 active |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Independent Backend, Database, and Web prayer-time gates active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Prayer Times — persisted member settings, explicit device-location consent, versioned calculation engine, seven-day schedule cache, next-prayer display, and database-level duplicate-alert prevention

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
- Backend response envelopes must be unwrapped before server-rendered Web pages consume member data.
- Account and prayer-setting writes must pass through same-origin authenticated server routes.
- Local storage may hold only non-secret calculated prayer schedules; persisted prayer settings remain server-side.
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
- DB-1.1 profile privacy migration and restore integrity passed.
- DB-1.2 profile-avatar ownership and lifecycle passed.
- DB-1.3 privacy-safe member discovery and bidirectional blocking passed.
- DB-1.4 persisted conversations, messages, groups, and invitations passed.
- DB-1.5 reports, moderation actions, and interaction rate limits passed.
- DB-1.6 moderation assignment, appeals, reversal, and risk integrity passed.
- Backend API v1.11.0 build and smoke tests passed.
- Web v0.2.0 authenticated shell, connected account settings, and initial Mihrab preferences passed.
- Multi-channel in-app, email, SMS, and push notification delivery passed.

---

## Active Delivery

- Run DB-1.7 through migration, integrity, backup, and restore checks.
- Run Backend v1.12.0 through Prisma generation, TypeScript, production build, seven-day prayer calculation, cache reuse, explicit location-consent rejection, worker dispatch, and duplicate-alert prevention.
- Run Web v0.3.0 through ESLint, strict TypeScript, and production Next.js build.
- Verify real registration/login response unwrapping, persisted Mihrab settings, next-prayer rendering, and the non-secret browser schedule cache.

---

## Next Gate

After DB-1.7, Backend v1.12.0, and Web v0.3.0 are green, add automatic access-token refresh and CSRF protection, avatar upload and session screens, then begin the iOS application foundation with native local prayer-notification scheduling. The canonical Quran read-only milestone remains blocked until an approved versioned dataset and expected integrity hashes are supplied.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-07
