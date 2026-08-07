# Al-Saad Backend API — Moderation and Abuse Protection v1.10.0

## Delivered

- Member, direct-message, and private-group abuse reports.
- One active report per reporter and target.
- Evidence snapshots captured when a report is created.
- Reporter history without exposing reviewer identity or security internals.
- Moderation queue with status, target, priority, and pagination filters.
- Separate `reports.read` and `reports.manage` permissions.
- Review lifecycle: `OPEN`, `IN_REVIEW`, `RESOLVED`, and `DISMISSED`.
- Resolution actions: warning, message removal, user suspension, and group archiving.
- User suspension revokes every active session immediately.
- Security audit events for report creation, review start, and final decisions.
- Persistent abuse-report integrity through backup and restore.

## Member Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/reports/users/:publicId` | Report a member |
| POST | `/api/v1/reports/messages/:publicId` | Report a received direct message |
| POST | `/api/v1/reports/groups/:publicId` | Report a private group membership |
| GET | `/api/v1/reports/me` | View submitted reports and outcomes |

All member endpoints require an active authenticated session.

## Moderation Endpoints

| Method | Path | Permission |
|---|---|---|
| GET | `/api/v1/admin/moderation/summary` | `reports.read` |
| GET | `/api/v1/admin/moderation/reports` | `reports.read` |
| GET | `/api/v1/admin/moderation/reports/:publicId` | `reports.read` |
| PATCH | `/api/v1/admin/moderation/reports/:publicId` | `reports.manage` |

## Evidence Rules

- User reports capture the public identifier, display name, and account state at report time.
- Message reports are accepted only from the recipient and capture a bounded message snapshot.
- Group reports are accepted only from current members and capture a bounded group snapshot.
- Evidence is visible only through the protected moderation queue.
- Security audit logs never copy message bodies or full evidence payloads.

## Resolution Rules

- `CONTENT_REMOVED` applies only to direct-message reports and performs a soft deletion.
- `USER_SUSPENDED` applies to the reported user, message sender, or group owner and revokes active sessions.
- `GROUP_ARCHIVED` applies only to group reports.
- `WARNING` records a completed moderation action without mutating the target.
- `DISMISSED` finalizes the report with `NONE` as the resolution action.
- Finalized reports cannot be changed.

## Abuse Rate Limits

- Direct messages: 20 per minute and 500 per day per sender.
- Group invitations: 10 per ten minutes and 100 per day per inviter.
- Abuse reports: 20 created reports per day per reporter.
- Limits are enforced server-side and return HTTP `429`.

## Database

DB-1.5 adds `abuse_reports` with:

- Exactly one target per report.
- Target-type and target-column consistency checks.
- Partial unique indexes preventing duplicate active reports.
- Moderation queue, reporter, target, and reviewer indexes.
- Cascading target ownership and reviewer `SET NULL` behavior.

## Automated Gate

The v1.10.0 smoke test verifies:

1. User, message, and group reports.
2. Duplicate active-report deduplication.
3. Reporter history.
4. Moderation permission enforcement and queue visibility.
5. Review-start transition.
6. Message content removal.
7. Group archiving.
8. User suspension and active-session revocation.
9. Direct-message HTTP 429 enforcement.
10. Group-invitation HTTP 429 enforcement.
11. DB-1.5 migration, seed, backup, and restore integrity.

## Next Gate

- Moderator assignment and workload views.
- User appeals and reversible moderation decisions.
- Automated spam heuristics and repeated-offender scoring.
- Begin the first approved Quran reference-data and read-only API milestone when the canonical dataset and integrity hashes are supplied.
