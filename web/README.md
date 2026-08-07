# Al-Saad Web

Arabic-first, right-to-left web application for the Al-Saad platform.

## Delivered in v0.3.0

- Responsive Arabic landing page and shared visual tokens.
- Registration page aligned with the Backend `RegisterDto` contract.
- Login page with TOTP or recovery-code challenge support.
- Server-side authentication proxy using HttpOnly cookies.
- Backend response-envelope unwrapping for registration, login, current member, and server settings pages.
- Secure logout that also attempts to revoke the persisted Backend session.
- Protected first-login experience: `قاعة النور`.
- Protected authenticated shell with dashboard navigation.
- Connected profile, privacy, experience, and notification-preference settings.
- Same-origin authenticated API proxy for account and prayer settings.
- Persisted `محراب السعد` prayer settings linked to Backend v1.12.0.
- Real calculated next prayer and daily prayer-time display.
- Seven-day non-secret browser schedule cache for light-data use.
- Device location is used only after browser permission and explicit persisted consent.
- Independent GitHub Actions quality gate for ESLint, TypeScript, and production build.

## Local development

```bash
cp .env.example .env.local
npm install
npm run dev -- --port 3001
```

The Backend API is expected at `AL_SAAD_API_URL`, which defaults to:

```text
http://127.0.0.1:3000/api/v1
```

## Security boundary

- Access and refresh tokens are never returned to application UI code after authentication.
- Tokens are stored in server-set HttpOnly cookies.
- The browser calls same-origin `/api/auth/*`, `/api/settings/*`, and `/api/prayer/*` routes.
- Account and prayer changes are proxied from the Next.js server to the Backend API.
- No authentication token is written to `localStorage` or `sessionStorage`.
- Local storage holds only the non-secret calculated prayer schedule used for light-data/offline preparation.
- Exact device coordinates are sent only after permission and are not copied into browser schedule cache or audit values.
- The first release still needs automatic refresh rotation, CSRF hardening for state-changing proxy routes, and deployment-specific cookie-domain review.

## Next web gate

- Confirm Backend v1.12.0, DB-1.7, and Web v0.3.0 workflows are green.
- Add automatic access-token refresh and CSRF protection.
- Add avatar upload and account-session screens.
- Add live countdown and schedule refresh when the browser regains connectivity.
- Add installable PWA/service-worker support after cache invalidation rules are reviewed.
