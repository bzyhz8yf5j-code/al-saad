# Al-Saad Backend API — Profile, Privacy, and Personalization v1.5.0

## Delivered

- Complete authenticated profile read and update APIs.
- Display name, avatar reference, biography, gender, birth date, country, and city management.
- Clearing optional profile fields with `null`.
- Profile completion percentage for client onboarding.
- Profile visibility and field-level privacy controls.
- Direct-message and group-invitation permissions.
- Preferred language and validated IANA timezone.
- Personalization, nearby mosque suggestions, content suggestions, and وضع السعد الخفيف preferences.
- Audit logging for profile, privacy, and personalization changes.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/users/me` | Complete private account view |
| GET | `/api/v1/users/me/profile` | Read profile and completion status |
| PATCH | `/api/v1/users/me/profile` | Update profile fields |
| GET | `/api/v1/users/me/privacy` | Read privacy controls |
| PATCH | `/api/v1/users/me/privacy` | Update privacy controls |
| GET | `/api/v1/users/me/preferences` | Read language, timezone, and personalization settings |
| PATCH | `/api/v1/users/me/preferences` | Update account preferences |

## Validation Rules

- Birth dates cannot be in the future.
- Country codes use ISO 3166-1 alpha-2.
- Timezones must be valid IANA timezone identifiers.
- Optional profile values may be cleared explicitly with `null`.
- Public profile settings never expose email or phone numbers.

## Automated Gate

The v1.5.0 smoke test validates:

1. Arabic and Baghdad defaults.
2. Future birth-date rejection.
3. Complete profile update and completion percentage.
4. Privacy visibility and field-level controls.
5. Invalid timezone rejection.
6. Language and timezone persistence.
7. Nearby mosque suggestions and light-data mode.
8. Optional profile-field clearing.

## Next Gate

- Privacy-enforced member profile rendering.
- Notification delivery workers and push-provider adapters.
- Media upload ownership for profile avatars.
- Account data export and deletion-request workflows.
