# Data Dictionary — `user_sessions`

## Metadata

| Item | Value |
|---|---|
| Project | Al-Saad Platform |
| Database version | DB-1.0 |
| Prisma model | `UserSession` |
| Source | `database/prisma/core/identity.prisma` |
| Status | Draft for DB-1.0 completion |

## Description

يحفظ جلسات تسجيل الدخول النشطة والمنتهية والموقوفة مع بيانات الأمان والنشاط.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key; generated UUID |
| `public_id` | VARCHAR(20) | Yes | Unique public identifier |
| `user_id` | UUID | Yes | Reference to `users.id` |
| `device_id` | UUID | No | Optional reference to `user_devices.id` |
| `status` | SessionStatus enum | Yes | Session state; defaults to `ACTIVE` |
| `access_token_hash` | CHAR(64) | Yes | Hash of the access-token identifier |
| `refresh_token_hash` | CHAR(64) | Yes | Unique refresh-token hash |
| `ip_address` | VARCHAR(45) | No | IPv4 or IPv6 address |
| `user_agent` | TEXT | No | Client user-agent string |
| `issued_at` | TIMESTAMPTZ(6) | Yes | Session issue time |
| `expires_at` | TIMESTAMPTZ(6) | Yes | Access-session expiry time |
| `refresh_expires_at` | TIMESTAMPTZ(6) | Yes | Refresh-token expiry time |
| `last_activity_at` | TIMESTAMPTZ(6) | Yes | Last activity timestamp |
| `revoked_at` | TIMESTAMPTZ(6) | No | Revocation timestamp |
| `revoke_reason` | VARCHAR(255) | No | Human-readable revocation reason |
| `created_at` | TIMESTAMPTZ(6) | Yes | Creation timestamp |
| `updated_at` | TIMESTAMPTZ(6) | Yes | Last update timestamp |

## Relationships

- Many sessions belong to one user.
- A session may belong to one registered device.
- Sessions are deleted when their user is deleted.
- If a device is removed, `device_id` becomes null and the session record remains auditable.

## Constraints

- `public_id` is unique.
- `refresh_token_hash` is unique.

## Indexes

- `idx_user_sessions_user_status`
- `idx_user_sessions_device`
- `idx_user_sessions_expires_at`
- `idx_user_sessions_refresh_expires`
- `idx_user_sessions_last_activity`

## DB-1.0 Review Checklist

- [ ] Confirm access and refresh expiry policies.
- [ ] Confirm idle-session revocation policy.
- [ ] Confirm session retention and audit duration.
- [ ] Verify migration output in PostgreSQL.
