# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v1.3

---

## Development Status

| Module | Status |
|---------|--------|
| Database | 🔄 DB-1.0 baseline through DB-1.5 moderation chain active |
| Backend API | 🔄 Moderation queues and abuse protection v1.10.0 active |
| Web | ⏳ Pending |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Reports, moderation actions, and interaction rate-limit gate active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Backend API — Abuse reports, moderation queues, resolution actions, and messaging/invitation rate limits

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
- OTP values, TOTP secrets, recovery codes, device fingerprints, push tokens, object keys, and provider secrets must never be exposed in API responses.
- Contact information and hidden profile fields must never be exposed through member-profile rendering or search.
- Profile avatars must be owned by the profile user and served only through privacy-aware routes.
- Direct-message and group-invitation modules must enforce `MemberInteractionsService`; client-side hiding is not security enforcement.
- A block in either direction must disable discovery, profile access, avatars, new direct messages, and group invitations.
- Existing direct-message history may remain readable after a block, but no new message may be persisted.
- Message body content must never be copied into security audit logs.
- Group invitations may only be created or cancelled by an owner or moderator.
- Moderation evidence is restricted to authorized reviewers and must not be copied into general audit logs.
- Finalized moderation reports are immutable.
- Message, invitation, and report rate limits must be enforced server-side.

---

## Last Completed Gates

- DB-1.0 baseline migration, seed idempotency, backup, and restore passed.
- DB-1.1 profile privacy migration and restore integrity passed.
- DB-1.2 profile-avatar ownership and lifecycle passed.
- DB-1.3 privacy-safe member discovery and bidirectional blocking passed.
- DB-1.4 persisted conversations, messages, groups, and invitations passed.
- Backend API `/api/v1` runtime gate passed on PostgreSQL 16.
- Authentication, account protection, trusted devices, and remote sessions passed.
- Profile, privacy, personalization, language, timezone, and light-data mode passed.
- Multi-channel in-app, email, SMS, and push notification delivery passed.
- Privacy-aware public, members-only, and private profiles passed.
- Compiled Backend startup and numeric environment validation passed.

---

## Active Delivery

Run DB-1.5 and Backend API v1.10.0 against PostgreSQL 16 and verify member, message, and group reports; duplicate-report prevention; evidence isolation; moderation permissions; queue filters; review transitions; message removal; user suspension and session revocation; group archiving; direct-message and invitation HTTP 429 limits; and backup/restore integrity.

---

## Next Gate

After v1.10.0 is green, add moderation assignment, appeals, reversible actions, and repeated-offender scoring. The first Quran read-only milestone remains blocked until an approved versioned dataset and expected integrity hashes are supplied.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-07
