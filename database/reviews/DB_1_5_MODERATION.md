# DB-1.5 — Moderation and Abuse Reports

## Migration

`database/prisma/migrations/5_db_1_5_moderation_abuse/migration.sql`

## Table: `abuse_reports`

Purpose: preserve member-submitted abuse reports and the complete moderation lifecycle for users, received direct messages, and private member groups.

| Column | Type | Rules |
|---|---|---|
| `id` | UUID | Primary key |
| `public_id` | varchar(20) | Public unique identifier |
| `reporter_id` | UUID | Required reporter; cascades with reporter deletion |
| `target_type` | enum | `USER`, `DIRECT_MESSAGE`, or `MEMBER_GROUP` |
| `reason` | enum | Normalized abuse reason |
| `details` | varchar(2000) | Optional non-blank reporter context |
| `status` | enum | `OPEN`, `IN_REVIEW`, `RESOLVED`, `DISMISSED` |
| `priority` | enum | Existing review priority enum |
| `reported_user_id` | UUID | User target only |
| `direct_message_id` | UUID | Message target only |
| `member_group_id` | UUID | Group target only |
| `evidence` | JSONB | Bounded target snapshot captured at submission |
| `reviewer_id` | UUID | Assigned or final reviewer; `SET NULL` on reviewer deletion |
| `moderator_note` | text | Reviewer decision context |
| `resolution_action` | enum | Action applied to the target |
| `resolved_at` | timestamptz | Required for final statuses |
| `created_at` | timestamptz | Submission timestamp |
| `updated_at` | timestamptz | Last update timestamp |

## Integrity Rules

- Exactly one target foreign key must be populated.
- The populated target must match `target_type`.
- `OPEN` and `IN_REVIEW` reports cannot have `resolved_at`.
- `RESOLVED` and `DISMISSED` reports must have `resolved_at`.
- A reporter may have only one active report for the same user, message, or group.
- Target deletion cascades the target-specific report; reviewer deletion preserves the report.

## Queue Indexes

- Status, priority, and creation time for moderation ordering.
- Reporter and creation time for member history.
- Separate user, message, and group target indexes.
- Reviewer and status for workload views.

## Recovery Gate

`database/sql/db1_5_moderation_integrity_checks.sql` validates the table, constraints, and partial unique indexes before and after backup restore.

RBAC permissions are validated separately by `database/sql/seed_idempotency_checks.sql` after the seed creates `reports.read` and `reports.manage`.
