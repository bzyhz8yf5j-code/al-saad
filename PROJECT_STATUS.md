# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v1.0

---

## Development Status

| Module | Status |
|---------|--------|
| Database | 🔄 DB-1.0 baseline, DB-1.1 privacy, and DB-1.2 avatar ownership chain active |
| Backend API | 🔄 Member profile privacy and avatar lifecycle v1.7.0 active |
| Web | ⏳ Pending |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Member profile and avatar runtime gate active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Backend API — Privacy-aware member profiles and owned profile-avatar lifecycle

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
- Contact information and hidden profile fields must never be exposed through member-profile rendering.
- Profile avatars must be owned by the profile user and served only through privacy-aware routes.

---

## Last Completed Gates

- DB-1.0 baseline migration, seed idempotency, backup, and restore passed.
- DB-1.1 profile privacy migration and restore integrity passed.
- Backend API `/api/v1` runtime gate passed on PostgreSQL 16.
- Authentication, account protection, trusted devices, and remote sessions passed.
- Profile, privacy, personalization, language, timezone, and light-data mode passed.
- Multi-channel in-app, email, SMS, and push notification delivery passed.
- Compiled Backend startup and numeric environment validation passed.

---

## Active Delivery

Run DB-1.2 and Backend API v1.7.0 against PostgreSQL 16 and verify public, members-only, and private profile access; per-field redaction; contact-information non-disclosure; image-signature validation; avatar ownership; replacement cleanup; removal cleanup; and backup/restore integrity.

---

## Next Gate

After v1.7.0 is green, implement privacy-safe member discovery and search, user blocking, and interaction restrictions before moving into the first Quran data and reading APIs.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-07
