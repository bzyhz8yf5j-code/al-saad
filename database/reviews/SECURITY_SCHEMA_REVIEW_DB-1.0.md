# DB-1.0 Security Schema Review

## Scope

- `security_tokens`
- `two_factor_authentication`
- `login_attempts`
- User relationship alignment

## Decisions

1. `SecurityToken.user_id` remains optional to support pre-account verification flows.
2. User-owned security tokens use `onDelete: Cascade` so unusable credentials do not survive account deletion.
3. Two-factor authentication is one-to-one with the user and uses `onDelete: Cascade`.
4. Login attempts use `onDelete: SetNull` so security history remains available after account deletion.
5. Raw OTP, reset, recovery, and login-challenge values are never stored.
6. Raw login identifiers are not stored in `login_attempts`; only a normalized hash is retained.

## Query and Index Review

| Use case | Supporting index |
|---|---|
| Find active token for a user and purpose | `idx_security_tokens_user_type_status` |
| Find target verification token | `idx_security_tokens_target_type` |
| Expire old tokens | `idx_security_tokens_expires_at` |
| Security reporting by status | `idx_security_tokens_status_created` |
| Brute-force checks by identifier | `idx_login_attempts_identifier_time` |
| User security timeline | `idx_login_attempts_user_time` |
| IP abuse detection | `idx_login_attempts_ip_time` |
| Failure-rate reporting | `idx_login_attempts_result_time` |

## Application Controls Required

- Per-IP and per-identifier rate limiting.
- Maximum token attempt enforcement.
- Single-use token state transitions.
- Automatic token expiration and cleanup.
- Account lockout with bounded duration and administrative unlock audit.
- TOTP secret encryption with external key management.
- Recovery-code hashing and one-time consumption.
- Security-event audit logging.

## Retention Proposal

- Login attempts: 180 days online, then archive or delete according to policy.
- Used, expired, or revoked security tokens: 30 days unless a shorter operational period is sufficient.
- Two-factor record: retained while the account exists; audit events carry historical changes.

## Validation Gate

- [ ] Prisma schema validates.
- [ ] Generated Prisma client compiles.
- [ ] Backend type-check succeeds.
- [ ] Backend build succeeds.
- [ ] Baseline migration preserves all named indexes and foreign-key actions.
