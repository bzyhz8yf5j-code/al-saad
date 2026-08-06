# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v0.9

---

## Development Status

| Module | Status |
|---------|--------|
| Database | ✅ DB-1.0 baseline and DB-1.1 profile privacy migration passed |
| Backend API | 🔄 Multi-channel notification delivery v1.6.0 active |
| Web | ⏳ Pending |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Notification delivery runtime gate active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Backend API — In-app, email, SMS, and push notification delivery workers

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
- OTP values, TOTP secrets, recovery codes, device fingerprints, push tokens, and provider secrets must never be exposed in API responses.
- Contact information must never be exposed through public-profile visibility settings.

---

## Last Completed Gates

- DB-1.0 baseline migration, seed idempotency, backup, and restore passed.
- DB-1.1 profile privacy migration and restore integrity passed.
- Backend API `/api/v1` runtime gate passed on PostgreSQL 16.
- Authentication, account protection, trusted devices, and remote sessions passed.
- Profile, privacy, personalization, language, timezone, and light-data mode passed.
- Compiled Backend startup and numeric environment validation passed.

---

## Active Delivery

Run Backend API v1.6.0 against PostgreSQL 16 and verify worker-secret enforcement, notification preference routing, in-app persistence, email and push queues, provider processing, quiet-hour deferral, retry states, and user inbox visibility.

---

## Next Gate

After v1.6.0 is green, enforce privacy on public member-profile rendering and add profile-avatar media ownership and replacement lifecycle.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-07
