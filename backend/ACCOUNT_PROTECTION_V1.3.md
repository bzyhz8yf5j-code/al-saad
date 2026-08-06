# Al-Saad Backend API — Account Protection v1.3.0

## Delivered

- Protected phone-number ownership flow.
- E.164 phone validation and uniqueness checks.
- SMS delivery abstraction through a configurable provider webhook.
- Test-only OTP exposure for CI without sending real messages.
- Login-attempt recording with hashed account identifiers.
- Temporary account lock after five failed attempts.
- Fifteen-minute lock window with security audit events.
- TOTP two-factor enrollment using authenticator applications.
- AES-256-GCM encryption for stored TOTP secrets.
- Ten single-use recovery codes stored only as SHA-256 hashes.
- Two-factor challenge enforcement before issuing login sessions.
- Challenge expiry, attempt limits, revocation, and audit events.

## Endpoints

| Method | Path | Authentication | Purpose |
|---|---|---|---|
| POST | `/api/v1/otp/phone/request` | Access token | Save a pending phone and request SMS OTP |
| POST | `/api/v1/otp/phone/verify` | Access token | Verify phone ownership |
| POST | `/api/v1/auth/2fa/enroll` | Access token | Generate TOTP secret and recovery codes |
| POST | `/api/v1/auth/2fa/enable` | Access token | Confirm TOTP and enable 2FA |
| POST | `/api/v1/auth/2fa/disable` | Access token | Disable 2FA with TOTP or recovery code |
| POST | `/api/v1/auth/2fa/login/verify` | Public challenge | Complete a challenged login |

## Login Protection Rules

- Every login attempt is recorded in `login_attempts`.
- Account identifiers are stored as SHA-256 hashes in attempt logs.
- Five consecutive failed attempts trigger a fifteen-minute lock.
- Successful authentication resets the failure counter and lock timestamp.
- Accounts with enabled 2FA receive no session until the second factor succeeds.

## Two-Factor Security Rules

- TOTP uses SHA-1, six digits, and a thirty-second period for authenticator compatibility.
- Verification accepts a clock window of one period before or after the current period.
- Secrets are encrypted before storage.
- Recovery codes are never stored in plaintext and are removed after first use.
- Login challenges expire after five minutes.
- Five incorrect second-factor attempts revoke the challenge.

## SMS Integration

The configured `SMS_WEBHOOK_URL` receives:

```json
{
  "to": "+964...",
  "message": "...",
  "sender": "Al-Saad"
}
```

An optional bearer token is read from `SMS_WEBHOOK_TOKEN`.

## Automated Gate

The Backend smoke test validates:

1. Email verification and password recovery remain operational.
2. Phone OTP request and verification.
3. Phone verification timestamp persistence.
4. TOTP enrollment and enablement.
5. Login challenge enforcement.
6. TOTP login completion.
7. Single-use recovery-code login.
8. Five-attempt temporary account lock.
9. Session revocation and logout behavior.

## Next Gate

- Device trust and session-management endpoints.
- User-controlled session revocation.
- Notification preferences and delivery history.
- Account security dashboard APIs.
