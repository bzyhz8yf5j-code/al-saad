# Al-Saad Web

Arabic-first, right-to-left web application for the Al-Saad platform.

## Delivered in v0.4.0

- Responsive Arabic landing page and protected member shell.
- Registration and login with TOTP or recovery-code challenge support.
- Access and refresh tokens stored only in server-set HttpOnly cookies.
- Automatic access-token refresh before protected-page rendering and on authenticated API `401` responses.
- Refresh-token rotation through a dedicated cookie-setting server route.
- Signed CSRF tokens, strict same-site cookie policy, and `Origin` validation for state-changing Web routes.
- Connected profile, privacy, experience, and notification settings.
- Profile avatar upload, replacement, private rendering, and removal.
- Connected session and device screen with revoke-other-sessions, device trust, and device revocation actions.
- Persisted `محراب السعد` settings, next-prayer display, and seven-day schedule cache.
- Independent GitHub Actions quality gate for the security boundary, ESLint, TypeScript, and production build.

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

Set `AL_SAAD_CSRF_SECRET` to a random value containing at least 32 characters before any production deployment.

## Security boundary

- Authentication tokens are never returned to browser application code after login.
- Tokens are never written to `localStorage` or `sessionStorage`.
- Account, prayer, avatar, session, and device mutations pass through same-origin server routes.
- State-changing routes validate the request origin; current clients also use a signed double-submit CSRF token.
- Refresh rotation occurs only on the server, and an invalid refresh token clears both authentication cookies.
- Avatar bytes are served through a privacy-aware authenticated proxy rather than exposing storage object keys.
- Local storage holds only the non-secret calculated prayer schedule used for light-data preparation.
- Exact device coordinates are sent only after permission and are not copied into browser schedule caches or audit values.

## Next web gate

- Confirm Web v0.4.0 is green in GitHub Actions.
- Add live prayer countdown and refresh after connectivity returns.
- Add explicit browser-device registration and push-permission onboarding.
- Add installable PWA/service-worker support after cache invalidation rules are reviewed.
- Begin the native iOS foundation and local prayer-notification scheduling.
