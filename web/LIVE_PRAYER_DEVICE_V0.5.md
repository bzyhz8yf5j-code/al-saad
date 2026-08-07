# Live Prayer and Browser Device — Web v0.5.0

## Delivered

- A live countdown for the next prayer, updated once per second.
- Schedule refresh when the browser returns online.
- Schedule refresh when the Mihrab tab becomes visible again.
- A guarded periodic refresh while the Mihrab remains open.
- Automatic transition refresh shortly after the current next-prayer time passes.
- Fallback to the last non-secret seven-day schedule stored on the device.
- Clear connected and light-mode status indicators.
- Explicit browser-device registration from `درع السعد`.
- A random local browser identifier used as the device registration key.
- Browser notification permission requested only through a member button.
- Device registration attached to the current persisted Backend session.

## Privacy and security boundary

- Browser registration does not inspect canvas, fonts, hardware serials, installed software, or other hidden fingerprinting signals.
- The local identifier is random and can be removed by clearing the site's browser storage.
- Authentication tokens remain server-only HttpOnly cookies.
- Device registration passes through the existing same-origin CSRF-protected proxy.
- Exact prayer coordinates are not written into the browser schedule cache.
- Notification permission alone is not treated as an active Push subscription.
- No placeholder Push token is sent to the Backend.

## Offline behavior

The Web experience can display the last saved prayer schedule while offline. A browser page cannot guarantee a notification after it has been closed. Reliable closed-app prayer alerts remain the responsibility of native iOS local notifications, or a future reviewed Service Worker and Web Push implementation.

## Remote Push boundary

Real browser Push remains pending until all of the following exist:

- A reviewed Service Worker lifecycle and cache invalidation policy.
- VAPID or provider credentials stored outside the repository.
- A subscription endpoint and key lifecycle in the Backend.
- Revocation and stale-subscription cleanup.
- Provider delivery tests and privacy review.

## Quality gate

`npm run test:live-experience` verifies that the live countdown, reconnect listeners, non-secret cache, explicit device registration, notification permission request, and protected device route remain wired. The normal Web check then runs ESLint, strict TypeScript, and the production Next.js build.
