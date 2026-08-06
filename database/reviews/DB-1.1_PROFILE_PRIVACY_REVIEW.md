# DB-1.1 Profile Privacy Review

## Scope

DB-1.1 adds account-level privacy and personalization columns to `users` without rewriting the committed DB-1.0 baseline.

## Migration

- Migration: `database/prisma/migrations/1_db_1_1_profile_privacy/migration.sql`
- New enum: `ProfileVisibility`
- New index: `idx_users_profile_visibility`

## Baseline Compatibility

The DB-1.0 schema preparation manifest excludes the DB-1.1 enum, user fields, and index when regenerating the historical baseline. Full Prisma validation and normal `prisma migrate deploy` still include DB-1.1.

## Privacy Controls

- Profile visibility: private, members, or public.
- Independent display controls for full name, birth date, gender, country, city, and biography.
- Direct-message and group-invitation permissions.

## Personalization Controls

- Preferred language.
- IANA timezone.
- Personalization enablement.
- Nearby mosque suggestions.
- وضع السعد الخفيف.
- Content suggestions.

## Integrity and Security

- All DB-1.1 columns are non-null with conservative defaults.
- Birth dates later than the current date are rejected by the API.
- Invalid IANA timezones are rejected by the API.
- Contact information is never made public through profile visibility flags.
- Profile, privacy, and preference changes generate audit events.

## Automated Verification

The Backend v1.5.0 gate verifies migration deployment, profile updates, profile completion calculation, optional-field clearing, privacy persistence, timezone validation, language settings, nearby mosque suggestions, and light-data mode.
