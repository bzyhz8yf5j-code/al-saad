# DB-1.6 — Moderation Assignments, Appeals, and Risk

## Scope

DB-1.6 extends the committed migration chain without changing historical migrations.

## Added to `abuse_reports`

- `subject_user_id`: database-derived owner of the reported account, message, or group.
- `assigned_at`, `review_started_at`, and `assignment_due_at`.
- `resolution_snapshot` for reversible actions.
- `overturned_at`, `overturned_by_id`, and `overturn_reason`.

A trigger derives `subject_user_id` from the report target and rejects any report whose affected account cannot be determined.

## New Tables

### `moderation_appeals`

- One appeal per report.
- Appellant and reviewer ownership.
- Open, in-review, upheld, overturned, and withdrawn states.
- Submitted, started, and resolved timestamps.

### `user_moderation_profiles`

- Persistent strike score and risk level.
- Resolution-action counters.
- Overturned-action counter.
- Nonnegative database constraint.

## Risk Weights

- Warning: 1
- Content removal: 2
- Group archive: 3
- User suspension: 5

## Restoration Boundary

- A content-removal snapshot stores the complete message body and prior deletion timestamp.
- A group snapshot stores the previous status.
- A user snapshot stores the previous account status and lock timestamp.
- Session revocations are never reversed.

## Migration Backfill

Existing DB-1.5 reports receive a derived subject account. Existing resolved actions are aggregated into `user_moderation_profiles` so risk views remain consistent after migration.

## Integrity Gate

The DB-1.6 check verifies:

- Required tables.
- Non-null derived subjects.
- Subject derivation trigger.
- One-appeal-per-report index.
- Appeal reason and nonnegative score constraints.
- Assignment indexes.
- Source and restored database integrity.
