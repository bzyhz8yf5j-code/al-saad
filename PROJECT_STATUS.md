# PROJECT STATUS

## Project
Al-Saad Platform

---

## Current Version

Foundation v0.5

---

## Development Status

| Module | Status |
|---------|--------|
| Database (DB-1.0) | ✅ Baseline, seed, backup, and restore gates passed |
| Backend API | 🔄 Account security and recovery v1.2.0 active |
| Web | ⏳ Pending |
| iOS | ⏳ Pending |
| Admin Panel | ⏳ Pending |
| Testing | 🟡 OTP and password-recovery runtime gate active |
| Deployment | ⏳ Pending |

---

## Current Milestone

Backend API — Account verification, OTP controls, password recovery, and security auditing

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
- OTP values must never be stored or logged in plaintext.

---

## Last Completed Gates

- Identity, security, and Quran DB-1.0 structures were aligned and documented.
- DB-1.0 baseline migration, seed idempotency, backup, and restore passed.
- Backend API `/api/v1` runtime gate passed on PostgreSQL 16.
- Access-token and persisted-session expiration were aligned.
- Refresh and logout revoke access immediately.
- Compiled Backend startup and numeric environment validation passed.

---

## Active Delivery

Run the Backend API v1.2.0 runtime gate for email verification, OTP request limits, password recovery, active-session revocation, old-password rejection, new-password login, and security audit writes.

---

## Next Gate

After v1.2.0 is green, implement phone ownership and SMS verification, login-attempt throttling and temporary lockout, then two-factor authentication enrollment and recovery codes.

---

## Quran Data Boundary

Canonical Quran text is not seeded until an approved versioned dataset and expected integrity hashes are supplied.

---

## Last Updated

2026-08-06
