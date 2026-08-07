# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v1.5

---

## Development Status

| Module | Status |
|---------|--------|
| Database | 🔄 DB-1.0 baseline through DB-1.6 moderation appeals and risk chain active |
| Backend API | 🔄 Moderation assignment, appeals, safe reversal, and risk scoring v1.11.0 active |
| Web | 🔄 Arabic foundation, authentication, and Qaat Al-Noor v0.1.0 active |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Backend moderation fix and independent Web quality gates active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Web Application — Arabic RTL design foundation, registration, login, two-factor challenge, secure server-side session cookies, and Qaat Al-Noor first experience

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
- Backend API `/api/v1` runtime gate passed on PostgreSQL 16.
- Authentication, account protection, trusted devices, and remote sessions passed.
- Profile, privacy, personalization, language, timezone, and light-data mode passed.
- Multi-channel in-app, email, SMS, and push notification delivery passed.
- Privacy-aware public, members-only, and private profiles passed.
- Compiled Backend startup and numeric environment validation passed.

---

## Active Delivery

- Verify the Backend v1.11.0 TypeScript correction for moderation workload and nullable subject data.
- Run Web v0.1.0 through ESLint, strict TypeScript, and the production Next.js build.
- Verify registration, login, two-factor challenge, HttpOnly session cookies, logout, and protected Qaat Al-Noor navigation against the Backend API.

---

## Next Gate

After the Backend and Web workflows are green, add the authenticated application shell, profile and privacy settings, notification preferences, and the first prayer-setting screens under محراب السعد. The canonical Quran read-only milestone remains blocked until an approved versioned dataset and expected integrity hashes are supplied.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-07
