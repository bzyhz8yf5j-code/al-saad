import { readFile } from 'node:fs/promises';

const requiredCsrfRoutes = [
  'app/api/auth/login/route.ts',
  'app/api/auth/register/route.ts',
  'app/api/auth/two-factor/route.ts',
  'app/api/auth/logout/route.ts',
  'app/api/auth/password/request/route.ts',
  'app/api/auth/password/reset/route.ts',
  'app/api/settings/account/route.ts',
  'app/api/settings/profile/route.ts',
  'app/api/settings/privacy/route.ts',
  'app/api/settings/preferences/route.ts',
  'app/api/settings/notifications/route.ts',
  'app/api/settings/avatar/route.ts',
  'app/api/prayer/settings/route.ts',
  'app/api/security/[...path]/route.ts',
  'app/api/nearby/[...path]/route.ts',
  'app/api/saad-seeds/[[...path]]/route.ts',
];

for (const path of requiredCsrfRoutes) {
  const content = await readFile(path, 'utf8');
  if (!content.includes('requireCsrf')) {
    throw new Error(`Missing CSRF validation in ${path}`);
  }
}

const authProxy = await readFile('lib/auth-proxy.ts', 'utf8');
if (!authProxy.includes('/auth/refresh') || !authProxy.includes('setAuthCookies')) {
  throw new Error('Automatic access-token refresh is not wired into the Web auth proxy');
}
if (!authProxy.includes('envelope.error?.message')) {
  throw new Error('Nested backend authentication errors are not surfaced safely');
}

if (!authProxy.includes("import { cache } from 'react'") || !authProxy.includes('const loadCurrentMember = cache(') || !authProxy.includes("cache: 'no-store'")) {
  throw new Error('Current member must use only request-scoped React memoization, without persistent caching');
}

const authStatusRoute = await readFile('app/api/auth/status/route.ts', 'utf8');
if (!authStatusRoute.includes("backendApiUrl('/health/ready')") || !authStatusRoute.includes("cache: 'no-store'")) {
  throw new Error('Authentication service readiness probe is missing or cacheable');
}

const authStatusHook = await readFile('lib/use-auth-service-status.ts', 'utf8');
for (const required of [
  "fetch('/api/auth/status'",
  'AUTOMATIC_RETRY_DELAYS_MS',
  'checkWithRetries',
  'AbortSignal.timeout(25_000)',
]) {
  if (!authStatusHook.includes(required)) {
    throw new Error(`Authentication cold-start retry is missing: ${required}`);
  }
}

const nextConfig = await readFile('next.config.ts', 'utf8');
if (!nextConfig.includes('microphone=(self)') || nextConfig.includes('microphone=()')) {
  throw new Error('Microphone security policy blocks same-origin voice features');
}
if (!nextConfig.includes('camera=()') || !nextConfig.includes('geolocation=(self)')) {
  throw new Error('Permissions-Policy lost camera/geolocation hardening');
}

const loginForm = await readFile('components/auth/login-form.tsx', 'utf8');
if (!loginForm.includes('/forgot-password')) {
  throw new Error('Login screen does not expose account recovery');
}
const recoveryForm = await readFile('components/auth/password-recovery-form.tsx', 'utf8');
for (const marker of [
  '/api/auth/password/request',
  '/api/auth/password/reset',
  'اسم المستخدم / البريد',
  'رقم الهاتف',
]) {
  if (!recoveryForm.includes(marker)) {
    throw new Error(`Password recovery UI is incomplete: ${marker}`);
  }
}

const routeProxy = await readFile('proxy.ts', 'utf8');
if (!routeProxy.includes('REFRESH_COOKIE') || !routeProxy.includes("'/security/:path*'")) {
  throw new Error('Protected-page refresh proxy or security matcher is missing');
}

for (const route of ['messages', 'notifications', 'supervision']) {
  if (!routeProxy.includes(`'/${route}/:path*'`)) {
    throw new Error(`Member utility route is missing refresh protection: ${route}`);
  }
}
const refreshRoute = await readFile('app/api/auth/refresh/route.ts', 'utf8');
if (!refreshRoute.includes('target.origin !== base.origin')) {
  throw new Error('Authentication refresh redirect is missing same-origin validation');
}

const sectionRegistry = await readFile('lib/saad-sections.ts', 'utf8');
const sectionSlugs = [
  ...sectionRegistry.matchAll(/slug: '([^']+)'/g),
].map((match) => match[1]);
for (const slug of sectionSlugs) {
  if (!routeProxy.includes(`'/${slug}/:path*'`)) {
    throw new Error(`Member section is missing refresh protection: ${slug}`);
  }
}

const sensitiveFiles = [
  'lib/auth-proxy.ts',
  'lib/authenticated-api.ts',
  'components/auth/login-form.tsx',
  'components/auth/register-form.tsx',
  'components/auth/password-recovery-form.tsx',
];
for (const path of sensitiveFiles) {
  const content = await readFile(path, 'utf8');
  if (/localStorage|sessionStorage/.test(content)) {
    throw new Error(`Authentication storage boundary was violated in ${path}`);
  }
}

console.log('Al-Saad Web session refresh, CSRF, recovery, voice permissions, account deletion, avatar, nearby mosque, Saad Seed, and device-management gate passed.');
