# Secure Account Management — Web v0.4.0

## Delivered

- Server-only access and refresh cookies.
- Automatic access-token renewal before protected page rendering.
- One-time authenticated API retry after Backend `401` with refresh-token rotation.
- Dedicated refresh route so rotated cookies are committed before the protected page is rendered.
- Signed CSRF token endpoint with strict same-site cookie settings.
- `Origin` validation on every state-changing Web proxy route.
- CSRF-aware login, registration, two-factor verification, and logout clients.
- Profile avatar upload, replacement, privacy-aware rendering, and removal.
- Connected security overview, session list, device list, revoke-other-sessions, trust toggle, and device revocation.
- Static security gate executed before ESLint, TypeScript, and production build.

## Security decisions

- Refresh tokens are never returned to client components.
- Invalid refresh rotation clears both authentication cookies.
- `returnTo` after refresh accepts only an internal absolute path beginning with one slash.
- Avatar uploads remain limited by the Backend to JPEG, PNG, or WebP and 5 MiB.
- Avatar storage keys and internal file identifiers are never exposed to browser code.
- The current session and current device cannot be revoked from the first Web screen accidentally.
- Existing same-origin settings clients remain accepted through verified `Origin` and `Sec-Fetch-Site`; migrated clients additionally send the signed token.

## Production requirements

- Set `AL_SAAD_CSRF_SECRET` to a random value containing at least 32 characters.
- Set `NEXT_PUBLIC_SITE_URL` to the exact public origin.
- Review secure-cookie domain and reverse-proxy HTTPS headers before deployment.
- Run `npm run check` and require a green `Web Application Check` before release.
