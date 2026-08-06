# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v0.6

---

## Development Status

| Module | Status |
|---------|--------|
| Database (DB-1.0) | ✅ Baseline, seed, backup, and restore gates passed |
| Backend API | 🔄 Phone, lockout, and two-factor security v1.3.0 active |
| Web | ⏳ Pending |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 Account-protection runtime gate active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Backend API — Phone ownership, login throttling, temporary lockout, and two-factor authentication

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
- OTP values, TOTP secrets, and recovery codes must never be stored in plaintext.

---

## Last Completed Gates

- Identity, security, and Quran DB-1.0 structures were aligned and documented.
- DB-1.0 baseline migration, seed idempotency, backup, and restore passed.
- Backend API `/api/v1` runtime gate passed on PostgreSQL 16.
- Access-token and persisted-session expiration were aligned.
- Refresh and logout revoke access immediately.
- Email verification, OTP controls, password recovery, and security auditing passed.
- Compiled Backend startup and numeric environment validation passed.

---

## Active Delivery

Run Backend API v1.3.0 against PostgreSQL 16 and verify phone OTP, SMS test delivery, phone ownership timestamps, failed-login recording, five-attempt temporary lockout, TOTP enrollment, second-factor login challenges, and single-use recovery codes.

---

## Next Gate

After v1.3.0 is green, implement trusted devices, user-visible session management, remote session revocation, notification preferences, and account security dashboard APIs.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-06
