# Data Dictionary — `user_blocks`

## Metadata

| Item | Value |
|---|---|
| Project | Al-Saad Platform |
| Database version | DB-1.3 |
| Prisma model | `UserBlock` |
| Source | `database/prisma/core/identity.prisma` |
| Status | Active |

## Description

يحفظ علاقات الحظر بين مستخدمي السعد، ويُستخدم لمنع اكتشاف الملف والتواصل والدعوات في كلا الاتجاهين.

## Columns

| Column | Type | Required | Description |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key |
| `blocker_id` | UUID | Yes | User who created the block |
| `blocked_id` | UUID | Yes | User who was blocked |
| `reason` | VARCHAR(255) | No | Optional private reason saved by the blocker |
| `created_at` | TIMESTAMPTZ(6) | Yes | Block creation timestamp |
| `updated_at` | TIMESTAMPTZ(6) | Yes | Last reason/update timestamp |

## Relationships

- `blocker_id` references `users.id` with cascade delete.
- `blocked_id` references `users.id` with cascade delete.

## Constraints

- Unique pair on `(blocker_id, blocked_id)`.
- `blocker_id` must not equal `blocked_id`.

## Indexes

- `uq_user_blocks_pair`
- `idx_user_blocks_blocker_created`
- `idx_user_blocks_blocked`

## Privacy Boundary

- The optional reason is visible only to the user who created the block.
- Public and member-profile responses never identify which party created a block.
- A block in either direction disables discovery and supported interactions.
