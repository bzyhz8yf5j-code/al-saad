# Al-Saad Backend API — Notification Delivery v1.6.0

## Delivered

- Multi-channel notification creation for in-app, email, SMS, and push delivery.
- Generic push-provider webhook adapter with bearer-token support.
- Protected internal worker endpoints secured by a dedicated high-entropy secret.
- Per-user channel and category preference enforcement.
- Quiet-hour deferral using the user's saved IANA timezone.
- Security notifications bypass quiet hours while still respecting the security-alert preference.
- One push delivery per active device with a saved push token.
- Three-attempt retry policy with failure reason and timestamps persisted in `notification_deliveries`.
- Safe delivery test mode for CI without contacting external providers.

## Internal Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/internal/notifications/enqueue` | Create a notification and its channel deliveries |
| POST | `/api/v1/internal/notifications/process` | Process a bounded batch of pending deliveries |
| GET | `/api/v1/internal/notifications/:id/deliveries` | Inspect delivery status for one notification |

Every internal endpoint requires the `x-worker-secret` header matching `NOTIFICATION_WORKER_SECRET`.

## Delivery Rules

- In-app delivery is persisted immediately when enabled.
- Email requires a verified account email and SMTP configuration.
- SMS requires a saved phone number and SMS webhook configuration.
- Push requires an active device with a non-null push token and push webhook configuration.
- Disabled notification categories are suppressed before a notification row is created.
- Non-security external deliveries remain pending during quiet hours and are retried on the next worker run.
- Failed provider calls become `RETRY` until the third attempt, then become `FAILED`.

## Production Scheduling

Run the worker endpoint from a trusted scheduler every minute or at another appropriate interval:

```text
POST /api/v1/internal/notifications/process
x-worker-secret: <NOTIFICATION_WORKER_SECRET>
content-type: application/json

{"limit":50}
```

The endpoint is idempotent for already delivered rows because it selects only `PENDING` and `RETRY` deliveries.

## Automated Gate

The v1.6.0 smoke test validates:

1. Internal endpoint rejection without the worker secret.
2. User notification preferences.
3. Active device registration with a push token.
4. In-app delivery at enqueue time.
5. Pending email and push delivery creation.
6. Worker processing in delivery test mode.
7. Delivery provider and status persistence.
8. Notification visibility in the user's inbox.

## Next Gate

- Public member-profile rendering with privacy enforcement.
- Profile-avatar media ownership and replacement lifecycle.
- Production provider adapters and delivery observability dashboards.
