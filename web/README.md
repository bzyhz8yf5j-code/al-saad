# Al-Saad Web

Arabic-first, right-to-left web application for the Al-Saad platform.

## Delivered in v0.1.0

- Responsive Arabic landing page and shared visual tokens.
- Registration page aligned with the Backend `RegisterDto` contract.
- Login page with TOTP or recovery-code challenge support.
- Server-side authentication proxy using HttpOnly cookies.
- Secure logout that also attempts to revoke the persisted Backend session.
- Protected first-login experience: `قاعة النور`.
- First-release prayer-alert requirement represented in the landing and first experience without fake prayer times.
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
- The browser calls same-origin `/api/auth/*` routes, which proxy the request to the Backend.
- No token is written to `localStorage` or `sessionStorage`.
- The first release still needs automatic refresh rotation, CSRF hardening for future state-changing proxy routes, and deployment-specific cookie-domain review.

## Next web gate

- Confirm the v0.1 quality workflow is green.
- Add authenticated application shell and navigation.
- Add profile, privacy, notification-preference, and prayer-setting screens.
- Build the calculation and local scheduling layer for prayer alerts under `محراب السعد`.
