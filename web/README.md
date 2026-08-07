# Al-Saad Web

Arabic-first, right-to-left web application for the Al-Saad platform.

## Delivered in v0.2.0

- Responsive Arabic landing page and shared visual tokens.
- Registration page aligned with the Backend `RegisterDto` contract.
- Login page with TOTP or recovery-code challenge support.
- Server-side authentication proxy using HttpOnly cookies.
- Secure logout that also attempts to revoke the persisted Backend session.
- Protected first-login experience: `قاعة النور`.
- Protected authenticated shell with dashboard navigation.
- Connected profile, privacy, experience, and notification-preference settings.
- Same-origin authenticated API proxy for account settings.
- First `محراب السعد` prayer-alert settings screen.
- Prayer settings are stored locally as a temporary first gate without displaying fabricated prayer times.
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
- The browser calls same-origin `/api/auth/*` and `/api/settings/*` routes.
- Account changes are proxied from the Next.js server to the Backend API.
- No authentication token is written to `localStorage` or `sessionStorage`.
- Local storage is currently used only for non-secret prayer preferences before the persisted prayer-settings model is introduced.
- The first release still needs automatic refresh rotation, CSRF hardening for state-changing proxy routes, and deployment-specific cookie-domain review.

## Next web gate

- Confirm the v0.2 quality workflow is green.
- Add automatic access-token refresh and CSRF protection.
- Add persisted prayer settings and an approved calculation engine.
- Cache several days of prayer times and schedule non-duplicate alerts.
- Add avatar upload and account-session screens.
