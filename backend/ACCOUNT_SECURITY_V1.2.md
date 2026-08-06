# Al-Saad Backend API — Account Security v1.2.0

## Delivered

- Email OTP request and verification.
- Password-reset OTP flow.
- OTP expiry after 10 minutes.
- Maximum of three OTP requests per target and type in ten minutes.
- Maximum verification-attempt enforcement.
- Revocation of older active OTP codes when a replacement is issued.
- Password hashing with bcrypt.
- Revocation of every active user session after password reset.
- Security audit events for OTP request, success, failure, and password reset.
- Account-existence privacy for recovery requests.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/otp/request` | Request an email OTP |
| POST | `/api/v1/otp/verify` | Verify an OTP, including email verification |
| POST | `/api/v1/otp/password/reset` | Reset a password with a valid password-reset OTP |

## Request Types

- `EMAIL_VERIFICATION`
- `PASSWORD_RESET`
- `LOGIN_CHALLENGE`

## Security Rules

- OTP values are never stored in plaintext.
- Only SHA-256 hashes are stored in `security_tokens`.
- OTP responses expose `testCode` only when `NODE_ENV=test` for automated CI validation.
- Production delivery requires configured SMTP credentials.
- Password reset invalidates all active sessions immediately.
- Audit metadata stores a target hash rather than the email address.

## Automated Gate

The Backend API smoke test validates:

1. Account registration.
2. Email OTP request and verification.
3. Verification timestamp exposure.
4. Access and refresh token rotation.
5. Password-reset OTP request.
6. Password reset.
7. Immediate session revocation.
8. Rejection of the old password.
9. Login using the new password.
10. Logout revocation.

## Next Security Gate

- Phone-number ownership and update flow.
- SMS-provider integration for `PHONE_VERIFICATION`.
- Login-attempt throttling and temporary account lockout.
- Two-factor authentication enrollment and recovery codes.
