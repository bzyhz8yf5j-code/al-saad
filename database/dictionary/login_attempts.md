# Data Dictionary — `login_attempts`

## Metadata

| Item | Value |
|---|---|
| Project | Al-Saad Platform |
| Database version | DB-1.0 |
| Prisma model | `LoginAttempt` |
| Source | `database/prisma/core/security.prisma` |
| Status | Reviewed for DB-1.0 |

## Description

يسجل محاولات تسجيل الدخول الناجحة والفاشلة لأغراض الحماية، اكتشاف الإساءة، والتحقيق الأمني من دون تخزين المعرّف الصريح.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key |
| `user_id` | UUID | No | User reference when resolved |
| `identifier_hash` | CHAR(64) | Yes | Hash of normalized email or phone |
| `was_successful` | BOOLEAN | Yes | Attempt outcome |
| `failure_reason` | VARCHAR(100) | No | Controlled failure code, not sensitive detail |
| `ip_address` | VARCHAR(45) | No | IPv4 or IPv6 address |
| `user_agent` | TEXT | No | Client user-agent string |
| `attempted_at` | TIMESTAMPTZ(6) | Yes | Attempt timestamp |

## Relationships

- An attempt may reference one user.
- If a user is deleted, the attempt remains and `user_id` becomes null for security analysis.

## Indexes

- `idx_login_attempts_identifier_time`
- `idx_login_attempts_user_time`
- `idx_login_attempts_ip_time`
- `idx_login_attempts_result_time`

## Security Rules

- Normalize the email or phone before hashing.
- Do not store passwords, OTP values, or raw identifiers in this table.
- Use controlled failure codes such as `INVALID_CREDENTIALS`, `ACCOUNT_LOCKED`, `TWO_FACTOR_REQUIRED`, and `RATE_LIMITED`.
- Apply retention limits and restrict access to authorized security and audit roles.
