# Al-Saad Backend API — Authentication Foundation

## Version

- Backend: `1.1.0`
- API prefix: `/api/v1`
- Database baseline: `DB-1.0`

## Delivery Scope

This delivery establishes the first executable Backend API gate after DB-1.0 operational readiness.

### Public endpoints

- `GET /api/v1/health/live`
- `GET /api/v1/health/ready`
- `GET /api/v1/system/info`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`

### Protected endpoints

- `GET /api/v1/auth/me`
- `POST /api/v1/auth/logout`

## Security Guarantees

- Access-token expiry and persisted session expiry use the same configured TTL.
- Refresh rotates the session and immediately revokes the previous access token.
- Logout revokes the active session and immediately invalidates its access token.
- Protected requests require an ACTIVE session, a matching access-token hash, an unexpired session, and an ACTIVE non-deleted user.
- Refresh tokens are stored only as SHA-256 hashes.

## Automated Gate

GitHub Actions performs the following against PostgreSQL 16:

1. Validate Prisma.
2. Type-check the application and seed.
3. Build the NestJS backend.
4. Apply the committed DB-1.0 migration.
5. Seed the RBAC foundation.
6. Start the compiled backend.
7. Verify health and readiness.
8. Register a temporary account.
9. Read the authenticated profile.
10. Rotate tokens and confirm the previous access token is rejected.
11. Log out and confirm the current access token is rejected.

## Next Delivery

Implement account verification and recovery APIs:

- Email/phone verification challenge.
- OTP request and verification limits.
- Password reset request and completion.
- Security audit events for authentication operations.
