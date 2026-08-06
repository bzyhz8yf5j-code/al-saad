# Data Dictionary — `user_devices`

## Metadata

| Item | Value |
|---|---|
| Project | Al-Saad Platform |
| Database version | DB-1.0 |
| Prisma model | `UserDevice` |
| Source | `database/prisma/core/identity.prisma` |
| Status | Draft for DB-1.0 completion |

## Description

يحفظ الأجهزة المسجلة أو الموثوقة لحساب المستخدم لدعم الجلسات والإشعارات والحماية.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key; generated UUID |
| `public_id` | VARCHAR(20) | Yes | Unique public identifier |
| `user_id` | UUID | Yes | Reference to `users.id` |
| `platform` | DevicePlatform enum | Yes | iOS, Android, web, or supported platform |
| `device_name` | VARCHAR(150) | No | User-visible device name |
| `device_model` | VARCHAR(100) | No | Hardware model |
| `operating_system` | VARCHAR(100) | No | Operating-system family |
| `os_version` | VARCHAR(50) | No | Operating-system version |
| `app_version` | VARCHAR(50) | No | Installed Al-Saad app version |
| `device_fingerprint` | VARCHAR(255) | No | Stable privacy-reviewed device fingerprint |
| `push_token` | TEXT | No | Push-notification token |
| `is_trusted` | BOOLEAN | Yes | Trusted-device flag; defaults to false |
| `is_active` | BOOLEAN | Yes | Active-device flag; defaults to true |
| `last_ip_address` | VARCHAR(45) | No | Last observed IPv4 or IPv6 address |
| `last_seen_at` | TIMESTAMPTZ(6) | No | Last activity timestamp |
| `created_at` | TIMESTAMPTZ(6) | Yes | Creation timestamp |
| `updated_at` | TIMESTAMPTZ(6) | Yes | Last update timestamp |
| `revoked_at` | TIMESTAMPTZ(6) | No | Device revocation timestamp |

## Relationships

- Many devices belong to one user.
- A device can have multiple sessions.
- A device can be linked to notification-delivery records.
- Device records are deleted when their user is deleted.

## Constraints

- `public_id` is unique.
- The combination of `user_id` and `device_fingerprint` is unique.

## Indexes

- `idx_user_devices_user_active`
- `idx_user_devices_platform`
- `idx_user_devices_last_seen`

## DB-1.0 Review Checklist

- [ ] Define fingerprint generation and privacy policy.
- [ ] Confirm push-token rotation behavior.
- [ ] Confirm trusted-device revocation rules.
- [ ] Verify migration output in PostgreSQL.
