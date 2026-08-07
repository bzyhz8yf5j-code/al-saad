# Al-Saad Backend v1.13.0 — Member moderation decisions

This milestone adds a privacy-safe member view over moderation decisions so an affected account can discover an eligible decision before using the existing appeal API.

## Member endpoint

`GET /api/v1/reports/decisions/me`

The authenticated member receives only decisions where that account is the moderation subject. Each item contains:

- report public ID;
- target type and a minimal target reference;
- report reason;
- resolution action and resolution time;
- overturn time when applicable;
- existing appeal public ID/status when one exists;
- the 14-day appeal deadline;
- an `appealEligible` boolean computed by the Backend.

## Privacy boundary

The member decision response does not expose:

- reporter identity;
- reviewer identity;
- moderation evidence;
- resolution snapshots;
- internal moderator notes;
- reviewer assignment or workload data.

The existing `POST /reports/decisions/:reportPublicId/appeal` endpoint remains the authority for appeal submission. Eligibility is revalidated server-side; the client-side boolean is informational and never authorization.

## Appeal rules

- Only the moderation subject can appeal the decision.
- The decision must be resolved with a non-`NONE` action.
- The decision must not already be overturned.
- The appeal window is 14 days from `resolvedAt`.
- Only one appeal may exist for a decision, including a withdrawn appeal.
- Finalized reports and appeals remain immutable.

## Verification

`moderation-appeals-risk-smoke-test.mjs` now verifies that the affected member can see the eligible decision before appeal, cannot see reporter/reviewer/internal-note fields, and that `appealEligible` becomes false after appeal submission.
