# Prayer Times Backend v1.12.0

## Delivered

- Persisted prayer settings per user.
- Explicit consent boundary for device coordinates.
- Supported Iraqi city coordinates with `Asia/Baghdad` timezone.
- Version-pinned `adhan-js@4.4.4` calculation engine.
- Configurable calculation method and Asr madhab.
- Seven-day default schedule with a maximum of fourteen days.
- Database schedule cache keyed by user and Gregorian date.
- Cache fingerprints include coordinates, timezone, method, madhab, and engine version.
- Per-prayer alert selection, before-time and at-time modes, and optional sunrise/Qiyam alerts.
- Unique alert delivery key preventing duplicate prayer alerts.
- Worker endpoint protected by the notification worker secret.
- Prayer-only quiet-hour bypass controlled by the user's prayer setting.
- Security audit entry for settings changes without copying exact coordinates into audit values.

## API

Authenticated member routes:

- `GET /api/v1/prayer-times/cities`
- `GET /api/v1/prayer-times/settings`
- `PATCH /api/v1/prayer-times/settings`
- `GET /api/v1/prayer-times/schedule?startDate=YYYY-MM-DD&days=7`

Internal worker route:

- `POST /api/v1/prayer-times/worker/dispatch?limit=50`
- Header: `x-worker-secret`

## Calculation boundary

`IRAQ_DEFAULT` currently maps to the Egyptian calculation parameters as a reviewable technical default. It is not presented as a religious ruling. Before public release, comparison fixtures from an approved Iraqi timetable or authority must be added and any required adjustments must be versioned.

## Alert idempotency

The database unique constraint on `(user_id, prayer_date, prayer, alert_kind)` is the final duplicate-prevention boundary. Re-running schedule generation updates an unsent row and never creates a second row for the same prayer event. Sent rows are preserved.

## Offline boundary

The Backend stores several days in `prayer_schedule_cache`. Web v0.3.0 additionally stores the returned non-secret schedule in browser local storage. Native iOS local-notification scheduling remains a later application milestone.
