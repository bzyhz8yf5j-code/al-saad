# DB-1.7 Prayer Times Review

## Scope

DB-1.7 adds only prayer-setting, calculated-schedule-cache, and alert-idempotency records. It does not modify historical DB-1.0 through DB-1.6 migrations.

## Tables

### `prayer_settings`

One row per user. Stores calculation and alert choices, city or consented coordinates, timezone, engine version, and enabled prayer categories.

### `prayer_schedule_cache`

One row per user and Gregorian date. Stores the calculated schedule as JSON together with the exact coordinates, method, madhab, timezone, engine version, SHA-256 fingerprint, and expiry.

### `prayer_alert_deliveries`

One row per user, date, prayer, and alert kind. This unique key is the final database guarantee against duplicate alerts.

## Integrity boundaries

- Coordinates must be supplied as a pair and remain inside geographic ranges.
- Device location requires a recorded consent time.
- Minutes-before must be between 1 and 60.
- Cache expiry must be later than generation time.
- A sent alert must have `delivered_at`.
- All prayer records cascade when the owning user is deleted.
- Backup and restore run DB-1.7 integrity checks on both source and restored databases.

## Privacy

Exact coordinates are stored only for the owning account's calculation. The audit log records calculation choices and enabled prayers but deliberately omits exact latitude and longitude.

## Deferred

- Versioned local minute adjustments.
- Approved Iraqi authority timetable comparison fixtures.
- Mosque-specific timetables.
- Native-device scheduled notification identifiers.
