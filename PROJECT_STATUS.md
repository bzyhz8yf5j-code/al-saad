# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v0.7

---

## Development Status

| Module | Status |
|---------|--------|
| Database (DB-1.0) | ✅ Baseline, seed, backup, and restore gates passed |
| Backend API | 🔄 Trusted devices, sessions, and notification preferences v1.4.0 active |
| Web | ⏳ Pending |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Account security management runtime gate active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Backend API — Trusted devices, remote session management, notification preferences, and account security overview

---

## Progress Rules

- Every file is version controlled.
- Every database table has documentation.
- No table is modified without version update.
- Documentation is updated before implementation.
- Main branch must remain green before advancing milestones.
- DB-2.0 models must not enter the DB-1.0 baseline migration.
- Backup archives and credentials must never be committed to Git.
- Protected API routes must validate both the JWT and its active persisted session.
- OTP values, TOTP secrets, recovery codes, device fingerprints, and push tokens must never be exposed in API responses.

---

## Last Completed Gates

- Identity, security, and Quran DB-1.0 structures were aligned and documented.
- DB-1.0 baseline migration, seed idempotency, backup, and restore passed.
- Backend API `/api/v1` runtime gate passed on PostgreSQL 16.
- Access-token and persisted-session expiration were aligned.
- Refresh and logout revoke access immediately.
- Email verification, OTP controls, password recovery, and security auditing passed.
- Phone ownership, SMS OTP, login lockout, TOTP, and recovery-code authentication passed.
- Compiled Backend startup and numeric environment validation passed.

---

## Active Delivery

Run Backend API v1.4.0 against PostgreSQL 16 and verify device-to-session linking, trusted-device controls, safe device responses, current-session detection, remote session and device revocation, notification preferences, quiet-hour validation, and account-security overview counts.

---

## Next Gate

After v1.4.0 is green, implement user profile and privacy controls, saved personalization fields, language and timezone preferences, and notification delivery workers.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-06
