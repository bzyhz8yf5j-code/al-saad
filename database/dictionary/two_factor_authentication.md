# Data Dictionary — `two_factor_authentication`

## Metadata

| Item | Value |
|---|---|
| Project | Al-Saad Platform |
| Database version | DB-1.0 |
| Prisma model | `TwoFactorAuthentication` |
| Source | `database/prisma/core/security.prisma` |
| Status | Reviewed for DB-1.0 |

## Description

يحفظ إعداد المصادقة الثنائية للمستخدم، بما في ذلك السر المشفر ورموز الاستعادة المحمية وحالة التفعيل.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key |
| `public_id` | VARCHAR(20) | Yes | Unique public identifier |
| `user_id` | UUID | Yes | Unique reference to `users.id` |
| `secret_encrypted` | TEXT | Yes | Encrypted TOTP secret; never plaintext |
| `recovery_codes` | JSONB | No | Hashed or encrypted one-time recovery codes |
| `is_enabled` | BOOLEAN | Yes | Activation state; defaults to false |
| `enabled_at` | TIMESTAMPTZ(6) | No | Activation timestamp |
| `disabled_at` | TIMESTAMPTZ(6) | No | Deactivation timestamp |
| `last_used_at` | TIMESTAMPTZ(6) | No | Last successful second-factor use |
| `created_at` | TIMESTAMPTZ(6) | Yes | Creation timestamp |
| `updated_at` | TIMESTAMPTZ(6) | Yes | Last update timestamp |

## Relationships

- One user has at most one two-factor authentication record.
- The record is deleted when the user is deleted.

## Constraints

- `public_id` is unique.
- `user_id` is unique.
- Enabling 2FA requires a verified challenge before `is_enabled` becomes true.

## Indexes

- `idx_two_factor_authentication_enabled`

## Security Rules

- Encrypt the TOTP secret with an application-managed key outside the database.
- Recovery codes must be one-time and stored only as hashes or strong ciphertext.
- Rotate the secret after account recovery or suspected compromise.
- Record enable, disable, recovery-code regeneration, and recovery events in audit logs.
