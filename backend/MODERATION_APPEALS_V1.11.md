# Al-Saad Backend API — Moderation Assignment, Appeals, and Risk v1.11.0

## Delivered

- Report claiming by an authorized reviewer.
- Manual assignment and release by users with `reports.assign`.
- A 24-hour review target for every assigned report.
- Reviewer workload with open, in-review, overdue, and unassigned counts.
- A dedicated `MODERATION_REVIEWER` system role named «مراجع السعد».
- Member appeals submitted within 14 days of a resolved moderation action.
- One appeal per moderation decision.
- Appeal states: open, in review, upheld, overturned, and withdrawn.
- Reversible snapshots captured before message removal, user suspension, or group archiving.
- Safe reversal when an appeal is overturned.
- Persistent repeated-offender scores and risk levels.
- Automatic strike removal when a decision is overturned.

## Assignment Endpoints

| Method | Path | Permission |
|---|---|---|
| GET | `/api/v1/admin/moderation/workload` | `reports.read` |
| POST | `/api/v1/admin/moderation/reports/:publicId/claim` | `reports.manage` |
| PATCH | `/api/v1/admin/moderation/reports/:publicId/assignment` | `reports.assign` |
| DELETE | `/api/v1/admin/moderation/reports/:publicId/assignment` | `reports.assign` |

A reviewer cannot resolve a report assigned to another reviewer. Releasing an assignment returns the report to `OPEN`.

## Member Appeal Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/reports/decisions/:reportPublicId/appeal` | Submit an appeal |
| GET | `/api/v1/reports/appeals/me` | View personal appeals and outcomes |
| DELETE | `/api/v1/reports/appeals/:appealPublicId` | Withdraw an open appeal |

Only the account affected by the decision can appeal. Dismissed reports, warnings with no affected account, expired decisions, and already-overturned decisions cannot create a new appeal.

## Appeal Administration

| Method | Path | Permission |
|---|---|---|
| GET | `/api/v1/admin/moderation/appeals` | `appeals.read` |
| PATCH | `/api/v1/admin/moderation/appeals/:publicId` | `appeals.manage` |
| GET | `/api/v1/admin/moderation/risk-profiles` | `moderation.risk.read` |

## Reversal Safety

- Message removal stores the full original body and prior deletion timestamp before mutation.
- Group archiving stores the previous group state.
- User suspension stores the previous account state and lock timestamp.
- Overturning restores only the captured prior state.
- Revoked sessions are never reactivated after a suspension is overturned; the user signs in again.
- Final appeal outcomes are immutable.
- Review snapshots and reviewer identities remain restricted to authorized moderation endpoints.

## Repeated-Offender Score

| Action | Strike weight |
|---|---:|
| Warning | 1 |
| Content removal | 2 |
| Group archive | 3 |
| User suspension | 5 |

Risk levels:

- `LOW`: 0–2
- `MEDIUM`: 3–5
- `HIGH`: 6–9
- `CRITICAL`: 10+

An overturned action subtracts its original weight and counter while incrementing `overturnedActions`.

## Database

DB-1.6 adds:

- Report assignment timestamps and due dates.
- A database-derived `subject_user_id` for every report.
- Resolution snapshots and overturn metadata.
- `moderation_appeals`.
- `user_moderation_profiles`.
- Subject, assignment, appeal queue, and risk indexes.
- Backfill of existing resolved decisions into moderation risk profiles.

## Automated Gate

The v1.11.0 smoke test verifies:

1. Assigning a report to «مراجع السعد».
2. Workload visibility.
3. Assigned-reviewer enforcement.
4. Content removal with a complete reversal snapshot.
5. Initial strike creation.
6. Appeal submission and queue visibility.
7. Appeal review and overturn.
8. Original message restoration.
9. Member-visible appeal outcome.
10. Strike and counter removal after overturn.
11. DB-1.6 migration, seed, backup, and restore integrity.

## Next Gate

- Begin the approved Quran reference-data and read-only API milestone when the canonical dataset and expected integrity hashes are supplied.
- If the Quran dataset remains unavailable, begin the first user-facing Web foundation and shared design-system milestone.
