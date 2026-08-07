# Al-Saad Backend API — Member Profiles and Avatar Lifecycle v1.7.0

## Delivered

- Privacy-aware member profile rendering by public user identifier.
- `PUBLIC`, `MEMBERS`, and `PRIVATE` access enforcement.
- Per-field visibility for full name, birth date, gender, country, city, and biography.
- Contact details and account-security settings are never included in member responses.
- Direct-message and group-invite capability flags respect the member's saved preferences.
- Optional authentication: public profiles work anonymously, while members-only profiles require an active session.
- Dedicated profile-avatar upload, replacement, download, and removal endpoints.
- JPEG, PNG, and WebP avatar support with MIME/signature validation and a 5 MB limit.
- Avatar files remain private in storage and are served only through the privacy-aware member route.
- Replaced and removed avatar files are marked deleted and physically removed from local storage.
- DB-1.2 ownership relation between `user_profiles.avatar_file_id` and `stored_files.id`.
- Historical DB-1.0 migration remains immutable; DB-1.1 and DB-1.2 are applied incrementally.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/members/:publicId` | Render a member profile under its privacy policy |
| GET | `/api/v1/members/:publicId/avatar` | Stream the current avatar after privacy authorization |
| POST | `/api/v1/users/me/avatar` | Upload or replace the authenticated user's avatar |
| DELETE | `/api/v1/users/me/avatar` | Remove the authenticated user's avatar |

The upload field name is `avatar` and the maximum accepted size is 5 MB.

## Privacy Rules

- `PUBLIC`: anonymous and authenticated visitors may view the profile.
- `MEMBERS`: only users with a valid active session may view the profile.
- `PRIVATE`: only the profile owner may view the profile.
- Hidden fields are returned as `null`; email, phone, roles, security state, and private preferences are omitted entirely.
- A hidden or inaccessible profile returns `404` to reduce account enumeration.

## Avatar Ownership Rules

- The uploaded avatar must be owned by the same user as the profile.
- One stored file can be linked to at most one profile avatar.
- The profile route exposes a controlled member-avatar URL rather than the underlying object key.
- Arbitrary external `avatarUrl` changes are no longer accepted through the profile DTO.
- Replacing an avatar atomically switches the profile relation and retires the previous file.

## Automated Gate

The v1.7.0 smoke test validates:

1. Anonymous public-profile access.
2. Members-only and private-profile enforcement.
3. Per-field redaction and contact-information non-disclosure.
4. Direct-message and group-invite capability flags.
5. Rejection of fake image content.
6. Avatar upload and controlled public streaming.
7. Replacement cleanup of the old stored file.
8. Avatar removal and storage cleanup.
9. DB-1.2 integrity before and after backup restore.

## Next Gate

- Member discovery and privacy-safe search.
- User blocking and interaction restrictions.
- Avatar transformation pipeline for production thumbnails and metadata stripping.
