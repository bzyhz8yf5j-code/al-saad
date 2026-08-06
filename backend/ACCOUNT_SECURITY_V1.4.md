# Al-Saad Backend API — Account Security v1.4.0

## Delivered

- Account security overview for verified contacts, 2FA state, session counts, and device counts.
- Safe session listing with a current-session marker.
- Remote revocation of one session or every other active session.
- Device registration linked to the current persisted session.
- Trusted-device enable and disable controls.
- Remote device revocation with automatic revocation of linked sessions.
- Safe device responses that do not expose fingerprints or push tokens.
- Notification preference management with quiet hours.
- Validation that enabled quiet hours include both start and end values.
- Audit events for device registration, device trust changes, remote revocation, and notification preference changes.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/security/overview` | Account security summary |
| GET | `/api/v1/security/sessions` | List sessions and identify the current session |
| POST | `/api/v1/security/sessions/:id/revoke` | Revoke one session |
| POST | `/api/v1/security/sessions/revoke-others` | Revoke all sessions except the current one |
| GET | `/api/v1/security/devices` | List safe device metadata |
| POST | `/api/v1/security/devices` | Register or refresh a device and attach it to the current session |
| PATCH | `/api/v1/security/devices/:id/trust` | Trust or untrust an active device |
| POST | `/api/v1/security/devices/:id/revoke` | Revoke a device and its active sessions |
| GET | `/api/v1/notifications/preferences/me` | Read notification preferences |
| PATCH | `/api/v1/notifications/preferences/me` | Update channels, categories, and quiet hours |

## Security Rules

- A user can access only their own devices and sessions.
- Device fingerprints and push tokens are never returned by list or registration responses.
- Revoking a device clears its push token, removes trust, and revokes linked sessions.
- Remote session revocation takes effect immediately because every protected request verifies the persisted session.
- Preference changes and security-device actions are written to the audit log.

## Automated Gate

The v1.4.0 smoke test validates:

1. Registering and linking a primary device to the current session.
2. Trusting a device.
3. Preventing fingerprint and push-token disclosure.
4. Rejecting incomplete quiet-hour configuration.
5. Updating notification channels and quiet hours.
6. Creating and identifying a second session and device.
7. Revoking all other sessions remotely.
8. Rejecting an access token from a revoked session.
9. Revoking another device remotely.
10. Verifying account-security overview counts.

## Next Gate

- User profile and privacy controls.
- Saved personalization fields and language/timezone settings.
- Notification delivery workers and real push-provider integration.
