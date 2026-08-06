# Data Dictionary — `security_tokens`

## Metadata

| Item | Value |
|---|---|
| Project | Al-Saad Platform |
| Database version | DB-1.0 |
| Prisma model | `SecurityToken` |
| Source | `database/prisma/core/security.prisma` |
| Status | Reviewed for DB-1.0 |

## Description

يحفظ رموز التحقق والاستعادة وتحديات تسجيل الدخول والمصادقة الثنائية بصيغة مجزأة، من دون تخزين الرمز الصريح.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key |
| `public_id` | VARCHAR(20) | Yes | Unique public identifier |
| `user_id` | UUID | No | Optional user reference |
| `type` | SecurityTokenType enum | Yes | Verification or recovery purpose |
| `status` | SecurityTokenStatus enum | Yes | Defaults to `ACTIVE` |
| `token_hash` | CHAR(64) | Yes | Unique SHA-256-compatible token hash |
| `target` | VARCHAR(255) | No | Email, phone, or protected destination |
| `attempt_count` | INTEGER | Yes | Failed verification count; defaults to 0 |
| `max_attempts` | INTEGER | Yes | Attempt limit; defaults to 5 |
| `ip_address` | VARCHAR(45) | No | Request IP address |
| `user_agent` | TEXT | No | Request client signature |
| `expires_at` | TIMESTAMPTZ(6) | Yes | Expiration timestamp |
| `used_at` | TIMESTAMPTZ(6) | No | Successful-use timestamp |
| `revoked_at` | TIMESTAMPTZ(6) | No | Manual or automatic revocation timestamp |
| `created_at` | TIMESTAMPTZ(6) | Yes | Creation timestamp |
| `updated_at` | TIMESTAMPTZ(6) | Yes | Last update timestamp |

## Relationships

- A token may belong to one user.
- Tokens are deleted when their owning user is deleted.
- Tokens may be created before a user record exists, such as initial email or phone verification.

## Constraints

- `public_id` is unique.
- `token_hash` is unique.
- Application logic must reject tokens when expired, used, revoked, or over `max_attempts`.

## Indexes

- `idx_security_tokens_user_type_status`
- `idx_security_tokens_target_type`
- `idx_security_tokens_expires_at`
- `idx_security_tokens_status_created`

## Security Rules

- Never log or store the plain token.
- Compare hashes using constant-time comparison where applicable.
- Revoke older active tokens of the same user, target, and type when issuing a replacement.
- Apply rate limits by identifier, IP address, and token type.
