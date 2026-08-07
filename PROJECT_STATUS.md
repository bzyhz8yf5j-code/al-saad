# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v1.6

---

## Development Status

| Module | Status |
|---------|--------|
| Database | 🔄 DB-1.0 baseline through DB-1.6 moderation appeals and risk chain active |
| Backend API | ✅ Moderation assignment, appeals, safe reversal, and risk scoring v1.11.0 green |
| Web | 🔄 Authenticated shell, account settings, and Mihrab prayer preferences v0.2.0 active |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Independent Backend, Database, and Web quality gates active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Web Application — protected member shell, dashboard, connected profile and privacy settings, experience preferences, notification preferences, and first Mihrab prayer-alert settings screen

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
- Account-setting writes must pass through same-origin authenticated server routes.
- Local storage may hold only non-secret temporary prayer preferences until the persisted prayer-settings model is introduced.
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
- Prayer times must never be displayed before a tested calculation method and location/timezone pipeline are active.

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
- Web v0.1.0 Arabic foundation, authentication, secure cookies, and Qaat Al-Noor passed.
- Multi-channel in-app, email, SMS, and push notification delivery passed.

---

## Active Delivery

- Run Web v0.2.0 through ESLint, strict TypeScript, and production Next.js build.
- Verify protected dashboard and navigation.
- Verify profile, privacy, experience, and notification settings against the Backend API.
- Verify first Mihrab prayer preferences are saved locally without displaying unverified times.

---

## Next Gate

After Web v0.2.0 is green, add automatic access-token refresh, CSRF protection, persisted prayer settings, an approved prayer-time calculation engine, multi-day offline cache, and non-duplicate local alert scheduling. The canonical Quran read-only milestone remains blocked until an approved versioned dataset and expected integrity hashes are supplied.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-07
