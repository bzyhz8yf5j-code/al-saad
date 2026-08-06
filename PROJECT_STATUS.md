# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v0.8

---

## Development Status

| Module | Status |
|---------|--------|
| Database | ✅ DB-1.0 baseline passed; DB-1.1 profile privacy migration active |
| Backend API | 🔄 Profile, privacy, and personalization v1.5.0 active |
| Web | ⏳ Pending |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Profile and personalization runtime gate active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Backend API — User profile, privacy controls, personalization, language, timezone, and light-data mode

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
- OTP values, TOTP secrets, recovery codes, device fingerprints, and push tokens must never be exposed in API responses.
- Contact information must never be exposed through public-profile visibility settings.

---

## Last Completed Gates

- DB-1.0 baseline migration, seed idempotency, backup, and restore passed.
- Backend API `/api/v1` runtime gate passed on PostgreSQL 16.
- Authentication, token rotation, logout revocation, and persisted-session checks passed.
- Email and phone verification, password recovery, login lockout, TOTP, and recovery codes passed.
- Trusted devices, remote session management, and notification preferences passed.
- Compiled Backend startup and numeric environment validation passed.

---

## Active Delivery

Run DB-1.1 and Backend API v1.5.0 against PostgreSQL 16 and verify profile updates, profile completion, optional-field clearing, privacy persistence, Arabic and Baghdad defaults, timezone validation, nearby mosque suggestions, content preferences, and وضع السعد الخفيف.

---

## Next Gate

After v1.5.0 is green, enforce privacy on member-profile rendering, add profile-avatar media ownership, and implement notification delivery workers with real push-provider adapters.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-06
