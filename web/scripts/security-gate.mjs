import { readFile } from 'node:fs/promises';

const requiredCsrfRoutes = [
  'app/api/auth/login/route.ts',
  'app/api/auth/register/route.ts',
  'app/api/auth/two-factor/route.ts',
  'app/api/auth/logout/route.ts',
  'app/api/settings/profile/route.ts',
  'app/api/settings/privacy/route.ts',
  'app/api/settings/preferences/route.ts',
  'app/api/settings/notifications/route.ts',
  'app/api/settings/avatar/route.ts',
  'app/api/prayer/settings/route.ts',
  'app/api/security/[...path]/route.ts',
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

const routeProxy = await readFile('proxy.ts', 'utf8');
if (!routeProxy.includes('REFRESH_COOKIE') || !routeProxy.includes("'/security/:path*'")) {
  throw new Error('Protected-page refresh proxy or security matcher is missing');
}

const sensitiveFiles = [
  'lib/auth-proxy.ts',
  'lib/authenticated-api.ts',
  'components/auth/login-form.tsx',
  'components/auth/register-form.tsx',
];
for (const path of sensitiveFiles) {
  const content = await readFile(path, 'utf8');
  if (/localStorage|sessionStorage/.test(content)) {
    throw new Error(`Authentication storage boundary was violated in ${path}`);
  }
}

console.log('Al-Saad Web session refresh, CSRF, avatar, and device-management gate passed.');
